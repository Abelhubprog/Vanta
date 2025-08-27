import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { ixCreateBetRequest, getAtaAddress } from '../services/anchor';
import { requireAuth } from './auth';

const schema = z.object({
  betId: z.number().int().positive(),
  stakeUsdc: z.number().int().positive(),
  totalOddsBps: z.number().int().min(10_000),
  // legs accepted but not used on-chain for MVP
  legs: z.array(z.object({ pick: z.string(), oddsBps: z.number().int().positive(), kickoffTs: z.number().int().positive() })).min(1).max(3),
  expiresTs: z.number().int().positive(),
});

const route = new Hono()
  .post('/bets/create', requireAuth, async (c) => {
    const body = schema.parse(await c.req.json());
    const bettor = new PublicKey(c.get('user').wallet);

    const connection = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    const bettorUsdc = getAtaAddress(usdcMint, bettor);

    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID || '11111111111111111111111111111111');
    const clientSeed = Buffer.alloc(8); clientSeed.writeBigUInt64LE(BigInt(body.betId));
    const { ix, betPda, escrowUsdc } = ixCreateBetRequest(programId, {
      bettor,
      usdcMint,
      bettorUsdc,
      clientSeed,
      stakeUsdc: BigInt(body.stakeUsdc),
      totalOddsBps: BigInt(body.totalOddsBps),
      expiresTs: BigInt(body.expiresTs),
    });

    const { blockhash } = await connection.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: bettor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);

    // Record in D1 for listing (best-effort)
    try {
      const id = betPda.toBase58();
      const picks = JSON.stringify(body.legs);
      const amount = body.stakeUsdc / 1_000_000;
      const total_odds = body.totalOddsBps / 10_000;
      const expires_at = new Date(body.expiresTs * 1000).toISOString();
      await c.env.DB.prepare(`INSERT OR REPLACE INTO bet_requests (id, user1_address, picks, amount, total_odds, status, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?, 'pending', datetime('now'), ?)`)
        .bind(id, bettor.toBase58(), picks, amount, total_odds, expires_at)
        .run();
      // Broadcast to bet room
      const stub = c.env.BetRoom.get(c.env.BetRoom.idFromName(id));
      await stub.fetch('https://do/broadcast', { method: 'POST', body: JSON.stringify({ type: 'bet_status', betPda: id, status: 'pending' }) });
    } catch (e) {
      console.warn('Failed to insert bet_requests row', e);
    }

    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64'), betPda: betPda.toBase58(), escrowAta: escrowUsdc.toBase58() });
  });

export default route;
