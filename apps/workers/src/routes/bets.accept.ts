import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { ixAcceptBetRequest } from '../services/anchor';
import { requireAuth } from './auth';

const schema = z.object({ betPda: z.string() });

const route = new Hono()
  .post('/bets/accept', requireAuth, async (c) => {
    const { betPda } = schema.parse(await c.req.json());
    const executor = new PublicKey(c.get('user').wallet);
    const connection = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);

    const ix = ixAcceptBetRequest(programId, { bet: new PublicKey(betPda), executor });
    const { blockhash } = await connection.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: executor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    try {
      await c.env.DB.prepare(`UPDATE bet_requests SET status='accepted', accepted_by=? , accepted_at=datetime('now') WHERE id=?`)
        .bind(executor.toBase58(), betPda)
        .run();
      const stub = c.env.BetRoom.get(c.env.BetRoom.idFromName(betPda));
      await stub.fetch('https://do/broadcast', { method: 'POST', body: JSON.stringify({ type: 'bet_status', betPda, status: 'accepted' }) });
    } catch {}
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
