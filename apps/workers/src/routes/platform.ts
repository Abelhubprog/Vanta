import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey, TransactionMessage, VersionedTransaction, TransactionInstruction } from '@solana/web3.js';
import { derivePlatformPda, anchorDiscriminator } from '../services/anchor';

type Bindings = { SOLANA_RPC: string; BETTING_PROGRAM_ID: string; USDC_MINT: string };

function ixInitializePlatform(programId: PublicKey, args: { authority: PublicKey; platform: PublicKey; usdcMint: PublicKey; feeBps: number }) {
  const fee = Buffer.alloc(2); fee.writeUInt16LE(args.feeBps);
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('initialize_platform')),
    fee,
    Buffer.from(args.usdcMint.toBytes()),
  ]);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: true },
    { pubkey: args.platform, isSigner: false, isWritable: true },
    { pubkey: PublicKey.default, isSigner: false, isWritable: false }, // system program placeholder below
  ];
  // ensure system program is provided as final account for init payer flows
  keys[2].pubkey = new PublicKey('11111111111111111111111111111111');
  return new TransactionInstruction({ programId, keys, data });
}

function decodePlatform(data: Buffer) {
  let o = 8; // skip disc
  const authority = new PublicKey(data.slice(o, o + 32)); o += 32;
  const usdcMint = new PublicKey(data.slice(o, o + 32)); o += 32;
  const fee = data.readUInt16LE(o); o += 2;
  const bump = data.readUInt8(o);
  return { authority: authority.toBase58(), usdcMint: usdcMint.toBase58(), platformFeeBps: fee, bump };
}

const route = new Hono<{ Bindings: Bindings }>()
  .get('/platform/config', async (c) => {
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
    const platform = derivePlatformPda(programId);
    const acc = await conn.getAccountInfo(platform);
    if (!acc) return c.json({ exists: false, platform: platform.toBase58() });
    return c.json({ exists: true, platform: platform.toBase58(), ...decodePlatform(Buffer.from(acc.data)) });
  })
  .post('/platform/init', async (c) => {
    const body = z.object({ feeBps: z.number().int().min(0).max(10000), usdcMint: z.string().optional() }).parse(await c.req.json());
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const programId = new PublicKey(c.env.BETTING_PROGRAM_ID);
    const platform = derivePlatformPda(programId);
    const feeBps = body.feeBps;
    const usdcMint = new PublicKey(body.usdcMint || c.env.USDC_MINT);
    const payer = new PublicKey((c.req.header('x-wallet') as string) || c.get('user')?.wallet || '11111111111111111111111111111111');
    const ix = ixInitializePlatform(programId, { authority: payer, platform, usdcMint, feeBps });
    const { blockhash } = await conn.getLatestBlockhash();
    const msg = new TransactionMessage({ payerKey: payer, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    return c.json({ txBase64: Buffer.from(tx.serialize()).toString('base64'), platform: platform.toBase58() });
  });

export default route;
