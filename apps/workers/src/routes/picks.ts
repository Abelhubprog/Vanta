
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { requireAuth } from './auth';
import { ixPostPick, toBytes32 } from '../services/anchor';

type Bindings = { SOLANA_RPC: string; TIPSTERS_PROGRAM_ID: string };

const route = new Hono<{ Bindings: Bindings }>()

  .get('/picks', async (c) => {
    const q = await c.env.DB.prepare(
      `SELECT pick_pda, tipster, sport, market, selection, odds_bps, kickoff_ts, status
       FROM picks WHERE status='pending' ORDER BY kickoff_ts ASC LIMIT 200`
    ).all();
    return c.json({ rows: q.results ?? [] });
  })

  .post('/picks/post', requireAuth, async (c) => {
    const body = z.object({
      oddsBps: z.number().int().positive(),
      kickoffTs: z.number().int().positive(),
      marketHash: z.string(),
      nonce: z.number().int().positive(),
    }).parse(await c.req.json());

    const authority = new PublicKey(c.get('user').wallet);
    const programId = new PublicKey(c.env.TIPSTERS_PROGRAM_ID);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');

    const { ix } = ixPostPick(programId, {
      authority,
      oddsBps: body.oddsBps,
      kickoffTs: BigInt(body.kickoffTs),
      marketHash: toBytes32(body.marketHash),
      nonce: BigInt(body.nonce),
    });

    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: authority, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
