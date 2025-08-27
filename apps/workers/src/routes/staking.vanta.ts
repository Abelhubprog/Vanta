
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { requireAuth } from './auth';
import { ixStakeVanta, ixClaimVanta, ixUnstakeVanta } from '../services/anchor';

type Bindings = {
  SOLANA_RPC: string;
  VANTA_STAKING_PROGRAM_ID: string;
  VANTA_MINT: string;
  VANTA_POOL: string;
  VANTA_POOL_VANTA: string;
  VANTA_POOL_REWARD: string;
};

const route = new Hono<{ Bindings: Bindings }>()

  .post('/staking/vanta/stake', requireAuth, async (c) => {
    const { amount } = z.object({ amount: z.number().int().positive() }).parse(await c.req.json());
    const staker = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.VANTA_STAKING_PROGRAM_ID);
    const vantaMint = new PublicKey(c.env.VANTA_MINT);

    const pool = new PublicKey(c.env.VANTA_POOL);
    const poolVanta = new PublicKey(c.env.VANTA_POOL_VANTA);

    const userVanta = getAssociatedTokenAddressSync(vantaMint, staker, true, TOKEN_PROGRAM_ID);
    const ix = ixStakeVanta(programId, {
      staker, vantaMint, userVanta, poolVanta, pool, amount: BigInt(amount),
    });

    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: staker, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  })

  .post('/staking/vanta/claim', requireAuth, async (c) => {
    const staker = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.VANTA_STAKING_PROGRAM_ID);

    const pool = new PublicKey(c.env.VANTA_POOL);
    const poolReward = new PublicKey(c.env.VANTA_POOL_REWARD);
    const userReward = poolReward; // if reward == VANTA, set to user's ATA for your setup

    const { blockhash } = await conn.getLatestBlockhash();
    const ix = ixClaimVanta(programId, { staker, pool, poolReward, userReward });
    const msg = new TransactionMessage({ payerKey: staker, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  })

  .post('/staking/vanta/unstake', requireAuth, async (c) => {
    const { amount } = z.object({ amount: z.number().int().positive() }).parse(await c.req.json());
    const staker = new PublicKey(c.get('user').wallet);
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.VANTA_STAKING_PROGRAM_ID);
    const vantaMint = new PublicKey(c.env.VANTA_MINT);

    const pool = new PublicKey(c.env.VANTA_POOL);
    const poolVanta = new PublicKey(c.env.VANTA_POOL_VANTA);
    const poolReward = new PublicKey(c.env.VANTA_POOL_REWARD);

    const userVanta = getAssociatedTokenAddressSync(vantaMint, staker, true, TOKEN_PROGRAM_ID);
    const userReward = userVanta;

    const { blockhash } = await conn.getLatestBlockhash();
    const ix = ixUnstakeVanta(programId, { staker, pool, poolVanta, userVanta, poolReward, userReward, amount: BigInt(amount) });
    const msg = new TransactionMessage({ payerKey: staker, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
