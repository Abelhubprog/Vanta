
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { anchorDiscriminator, toU16LE, toI64LE } from '../services/anchor';
import { requireAuth } from './auth';

function isAdmin(c: any) {
  const u = c.get('user');
  if (!u) return false;
  if (u.roles?.includes('admin')) return true;
  if (c.env.ADMIN_PUBKEY && u.wallet === c.env.ADMIN_PUBKEY) return true;
  return false;
}

function ixInitPlatform(programId: PublicKey, args: {
  admin: PublicKey; platform: PublicKey;
  usdcMint: PublicKey; vantaMint: PublicKey;
  platformTreasury: PublicKey; tipsterTreasury: PublicKey; executorTreasury: PublicKey;
  settleSla: bigint; cashoutSla: bigint; pf: number; tf: number; ef: number;
}) {
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('initialize_platform')),
    toI64LE(args.settleSla),
    toI64LE(args.cashoutSla),
    toU16LE(args.pf),
    toU16LE(args.tf),
    toU16LE(args.ef),
  ]);
  const keys = [
    { pubkey: args.admin, isSigner: true, isWritable: true },
    { pubkey: args.platform, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: args.vantaMint, isSigner: false, isWritable: false },
    { pubkey: args.platformTreasury, isSigner: false, isWritable: false },
    { pubkey: args.tipsterTreasury, isSigner: false, isWritable: false },
    { pubkey: args.executorTreasury, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

function ixUpdateParams(programId: PublicKey, args: {
  admin: PublicKey; platform: PublicKey; settleSla: bigint; cashoutSla: bigint;
}) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('update_params')), toI64LE(args.settleSla), toI64LE(args.cashoutSla)]);
  const keys = [
    { pubkey: args.admin, isSigner: true, isWritable: true },
    { pubkey: args.platform, isSigner: false, isWritable: true },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

const route = new Hono()
  .post('/admin/registry/init', requireAuth, async (c) => {
    if (!isAdmin(c)) return c.json({ error: 'forbidden' }, 403);
    const body = z.object({
      platformPda: z.string(),
      usdcMint: z.string(),
      vantaMint: z.string(),
      platformTreasury: z.string(),
      tipsterTreasury: z.string(),
      executorTreasury: z.string(),
      settleSla: z.number().int().positive(),
      cashoutSla: z.number().int().positive(),
      platformFeeBps: z.number().int().min(0).max(10000),
      tipsterFeeBps: z.number().int().min(0).max(10000),
      executorFeeBps: z.number().int().min(0).max(10000),
    }).parse(await c.req.json());

    const admin = new PublicKey(c.get('user').wallet);
    const programId = new PublicKey(c.env.REGISTRY_PROGRAM_ID);
    const platform = new PublicKey(body.platformPda);

    const ix = ixInitPlatform(programId, {
      admin, platform,
      usdcMint: new PublicKey(body.usdcMint),
      vantaMint: new PublicKey(body.vantaMint),
      platformTreasury: new PublicKey(body.platformTreasury),
      tipsterTreasury: new PublicKey(body.tipsterTreasury),
      executorTreasury: new PublicKey(body.executorTreasury),
      settleSla: BigInt(body.settleSla),
      cashoutSla: BigInt(body.cashoutSla),
      pf: body.platformFeeBps, tf: body.tipsterFeeBps, ef: body.executorFeeBps,
    });
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: admin, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  })

  .post('/admin/registry/update', requireAuth, async (c) => {
    if (!isAdmin(c)) return c.json({ error: 'forbidden' }, 403);
    const body = z.object({
      platformPda: z.string(),
      settleSla: z.number().int().positive(),
      cashoutSla: z.number().int().positive(),
    }).parse(await c.req.json());

    const admin = new PublicKey(c.get('user').wallet);
    const programId = new PublicKey(c.env.REGISTRY_PROGRAM_ID);
    const platform = new PublicKey(body.platformPda);
    const ix = ixUpdateParams(programId, { admin, platform, settleSla: BigInt(body.settleSla), cashoutSla: BigInt(body.cashoutSla) });

    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: admin, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64') });
  });

export default route;
