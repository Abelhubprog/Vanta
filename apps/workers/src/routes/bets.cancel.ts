
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { anchorDiscriminator, getAtaAddress } from '../services/anchor';
import { requireAuth } from './auth';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';

function ixCancelUnaccepted(programId: PublicKey, args: { bettor: PublicKey; bet: PublicKey; usdcMint: PublicKey }) {
  const data = Buffer.from(anchorDiscriminator('cancel_unaccepted'));
  const escrow = getAtaAddress(args.usdcMint, args.bet);
  const bettorUsdc = getAtaAddress(args.usdcMint, args.bettor);
  const keys = [
    { pubkey: args.bettor, isSigner: true, isWritable: true },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: escrow, isSigner: false, isWritable: true },
    { pubkey: bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

const route = new Hono()
  .post('/bets/cancel', requireAuth, async (c) => {
    const body = z.object({ betPda: z.string() }).parse(await c.req.json());
    const bettor = new PublicKey(c.get('user').wallet);
    const bet = new PublicKey(body.betPda);
    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
    const usdcMint = new PublicKey(c.env.USDC_MINT);

    const ix = ixCancelUnaccepted(programId, { bettor, bet, usdcMint });
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: bettor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
