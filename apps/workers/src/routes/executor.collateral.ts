
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { requireAuth } from './auth';
import { ixExecutorRegister, ixExecutorDepositUsdc, ixExecutorWithdrawUsdc } from '../services/anchor';

type Bindings = {
  SOLANA_RPC: string;
  EXECUTOR_STAKING_PROGRAM_ID: string;
  USDC_MINT: string;
};

const route = new Hono<{ Bindings: Bindings }>()
  .get('/executor/stake/:owner', async (c) => {
    const owner = new PublicKey(c.req.param('owner'));
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.EXECUTOR_STAKING_PROGRAM_ID);
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    // stake PDA: seeds ["stake", owner]
    const [stake] = PublicKey.findProgramAddressSync([Buffer.from('stake'), owner.toBuffer()], programId);
    const vault = getAssociatedTokenAddressSync(usdcMint, stake, true, TOKEN_PROGRAM_ID);
    const bal = await conn.getTokenAccountBalance(vault).catch(() => ({ value: { amount: '0' } } as any));
    return c.json({ owner: owner.toBase58(), vault: vault.toBase58(), amount: bal.value.amount });
  })

  .post('/executor/register', requireAuth, async (c) => {
    const executor = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.EXECUTOR_STAKING_PROGRAM_ID);
    const { ix } = ixExecutorRegister(programId, { executor });

    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: executor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  })

  .post('/executor/deposit', requireAuth, async (c) => {
    const { amount } = z.object({ amount: z.number().int().positive() }).parse(await c.req.json());
    const executor = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.EXECUTOR_STAKING_PROGRAM_ID);
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    const userUsdc = getAssociatedTokenAddressSync(usdcMint, executor, true, TOKEN_PROGRAM_ID);

    const ix = ixExecutorDepositUsdc(programId, { executor, usdcMint, userUsdc });
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: executor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  })

  .post('/executor/withdraw', requireAuth, async (c) => {
    const { amount } = z.object({ amount: z.number().int().positive() }).parse(await c.req.json());
    const executor = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.EXECUTOR_STAKING_PROGRAM_ID);
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    const userUsdc = getAssociatedTokenAddressSync(usdcMint, executor, true, TOKEN_PROGRAM_ID);

    const ix = ixExecutorWithdrawUsdc(programId, { executor, usdcMint, userUsdc, amount: BigInt(amount) });
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: executor, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
