import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { getAtaAddress, ixResolveBet, derivePlatformPda } from '../services/anchor';
import { requireAuth } from './auth';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';

type Bindings = {
  SOLANA_RPC: string;
  BETTING_PROGRAM_ID: string;
  USDC_MINT: string;
  PLATFORM_TREASURY_USDC: string;
};

const schema = z.object({ betPda: z.string(), win: z.boolean() });

function buildSettleIx(
  programId: PublicKey,
  args: {
    bet: PublicKey;
    authority: PublicKey;
    usdcMint: PublicKey;
    bettorUsdc: PublicKey;
    platformTreasury: PublicKey;
    tipsterTreasury: PublicKey;
    executorTreasury: PublicKey;
    outcome: number;
    payoutToBettor: bigint;
    pf: number; tf: number; ef: number;
  }
): TransactionInstruction {
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('settle_bet')),
    Buffer.from([args.outcome]),                 // Outcome enum u8
    toU64LE(args.payoutToBettor),               // u64
    toU16LE(args.pf),                            // u16
    toU16LE(args.tf),
    toU16LE(args.ef),
  ]);

  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: getAtaAddress(args.usdcMint, args.bet), isSigner: false, isWritable: true }, // escrow
    { pubkey: args.bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: args.platformTreasury, isSigner: false, isWritable: true },
    { pubkey: args.tipsterTreasury, isSigner: false, isWritable: true },
    { pubkey: args.executorTreasury, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export const route = new Hono<{ Bindings: Bindings }>()
  .post('/bets/resolve', requireAuth, async (c) => {
    const body = schema.parse(await c.req.json());
    const connection = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
    const platform = derivePlatformPda(programId);
    const bet = new PublicKey(body.betPda);
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    const escrowAta = getAtaAddress(usdcMint, bet);
    // Derive bettor from on-chain Bet account layout: [8 disc][32 bettor]...
    const acc = await connection.getAccountInfo(bet);
    if (!acc) return c.json({ error: 'bet_not_found' }, 404);
    const bettor = new PublicKey(Buffer.from(acc.data).slice(8, 8 + 32));
    const bettorUsdc = getAtaAddress(usdcMint, bettor);
    const platformFeeAta = new PublicKey(c.env.PLATFORM_TREASURY_USDC);
    // executor ATA not used by program logic currently; send platform fee ATA as placeholder to satisfy account list
    const executorUsdc = platformFeeAta;

    const ix = ixResolveBet(programId, { platform, bet, usdcMint, escrowAta, bettorUsdc, executorUsdc, platformFeeAta, win: body.win });
    const { blockhash } = await connection.getLatestBlockhash();
    const payer = new PublicKey(c.get('user').wallet);
    const msg = new TransactionMessage({ payerKey: payer, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    try {
      await c.env.DB.prepare(`UPDATE bet_requests SET status='resolved', resolved_at=datetime('now') WHERE id=?`).bind(body.betPda).run();
      const stub = c.env.BetRoom.get(c.env.BetRoom.idFromName(body.betPda));
      await stub.fetch('https://do/broadcast', { method: 'POST', body: JSON.stringify({ type: 'bet_status', betPda: body.betPda, status: 'resolved' }) });
    } catch {}
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });
export default route;
