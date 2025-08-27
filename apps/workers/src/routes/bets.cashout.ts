
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { requireAuth } from './auth';
import { ixCashoutOpen, ixCashoutAccept, ixCashoutExpire, ixConfirmPlacement, toBytes32 } from '../services/anchor';

type Bindings = { SOLANA_RPC: string; BETTING_PROGRAM_ID: string; USDC_MINT: string };

const base = new Hono<{ Bindings: Bindings }>();

const openSchema = z.object({
  betPda: z.string(),
  nonce: z.number().int().positive(),
  amount: z.number().int().positive(),
  expiresTs: z.number().int().positive(),
  kind: z.enum(['request', 'offer']),
});
base.post('/bets/cashout', requireAuth, async (c) => {
  const b = openSchema.parse(await c.req.json());
  const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
  const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
  const maker = new PublicKey(c.get('user').wallet);
  const bet = new PublicKey(b.betPda);

  const { ix } = ixCashoutOpen(programId, {
    maker,
    bet,
    nonce: BigInt(b.nonce),
    amount: BigInt(b.amount),
    expiresTs: BigInt(b.expiresTs),
    variant: b.kind,
  });

  const { blockhash } = await conn.getLatestBlockhash();
  const msg = new TransactionMessage({ payerKey: maker, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
  const tx = new VersionedTransaction(msg);
  return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
});

const acceptSchema = z.object({
  betPda: z.string(),
  offerPda: z.string(),
  bettor: z.string(),
});
base.post('/bets/cashout/accept', requireAuth, async (c) => {
  const b = acceptSchema.parse(await c.req.json());
  const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
  const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
  const usdcMint = new PublicKey(c.env.USDC_MINT);

  const counterparty = new PublicKey(c.get('user').wallet);
  const bet = new PublicKey(b.betPda);
  const offer = new PublicKey(b.offerPda);
  const bettor = new PublicKey(b.bettor);

  const ix = ixCashoutAccept(programId, { counterparty, bet, offer, usdcMint, bettor });
  const { blockhash } = await conn.getLatestBlockhash();
  const msg = new TransactionMessage({ payerKey: counterparty, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
  const tx = new VersionedTransaction(msg);
  return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
});

base.post('/bets/cashout/expire', requireAuth, async (c) => {
  const { offerPda } = z.object({ offerPda: z.string() }).parse(await c.req.json());
  const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
  const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
  const ix = ixCashoutExpire(programId, { offer: new PublicKey(offerPda) });
  const payer = new PublicKey(c.get('user').wallet);
  const { blockhash } = await conn.getLatestBlockhash();
  const msg = new TransactionMessage({ payerKey: payer, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
  const tx = new VersionedTransaction(msg);
  return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
});

const confirmSchema = z.object({
  betPda: z.string(),
  externalRefHash: z.string(),
  proofHash: z.string().optional(),
});
base.post('/bets/confirm', requireAuth, async (c) => {
  const b = confirmSchema.parse(await c.req.json());
  const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
  const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
  const executor = new PublicKey(c.get('user').wallet);
  const bet = new PublicKey(b.betPda);

  const ix = ixConfirmPlacement(programId, {
    executor, bet,
    externalRefHash: toBytes32(b.externalRefHash),
    proofHash: b.proofHash ? toBytes32(b.proofHash) : undefined,
  });
  const { blockhash } = await conn.getLatestBlockhash();
  const msg = new TransactionMessage({ payerKey: executor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
  const tx = new VersionedTransaction(msg);
  return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
});

export default base;
