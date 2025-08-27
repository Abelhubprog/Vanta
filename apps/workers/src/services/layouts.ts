
import { PublicKey } from '@solana/web3.js';
import { struct, u8, u32, u64, i64, option, vec } from '@coral-xyz/borsh';

// Minimal Borsh helpers
function pubkey(c: any) { return { property: c, decode: (b: Buffer, o: number) => ({ obj: new PublicKey(b.slice(o, o + 32)), offset: o + 32 }) }; }

export type Leg = { pick: PublicKey; oddsBps: bigint; kickoffTs: bigint };
export type BetSlip = {
  bettor: PublicKey;
  accepted_by: PublicKey | null;
  legs: Leg[];
  stake_usdc: bigint;
  total_odds_bps: bigint;
  created_ts: bigint;
  expires_ts: bigint;
  state: number;
  placed_ts: bigint | null;
  external_ref_hash: Uint8Array | null;
  proof_hash: Uint8Array | null;
  bump: number;
};

// Rough decoder (Aligns with Anchor-serialized Vec<Leg> layouts in our lib.rs)
export function decodeBetSlip(data: Buffer): BetSlip {
  let o = 8; // skip Anchor account discriminator
  const bettor = new PublicKey(data.slice(o, o + 32)); o += 32;
  // Option<Pubkey>
  const hasExec = data.readUInt8(o); o += 1;
  let accepted_by: PublicKey | null = null;
  if (hasExec) { accepted_by = new PublicKey(data.slice(o, o + 32)); o += 32; }

  const legsLen = data.readUInt32LE(o); o += 4;
  const legs: Leg[] = [];
  for (let i = 0; i < legsLen; i++) {
    const pick = new PublicKey(data.slice(o, o + 32)); o += 32;
    const oddsBps = data.readBigUInt64LE(o); o += 8;
    const kickoffTs = data.readBigInt64LE(o); o += 8;
    legs.push({ pick, oddsBps, kickoffTs });
  }
  const stake_usdc = data.readBigUInt64LE(o); o += 8;
  const total_odds_bps = data.readBigUInt64LE(o); o += 8;
  const created_ts = data.readBigInt64LE(o); o += 8;
  const expires_ts = data.readBigInt64LE(o); o += 8;
  const state = data.readUInt8(o); o += 1;
  const hasPlaced = data.readUInt8(o); o += 1;
  const placed_ts = hasPlaced ? data.readBigInt64LE(o) : null; o += hasPlaced ? 8 : 0;
  const hasExt = data.readUInt8(o); o += 1;
  const external_ref_hash = hasExt ? data.slice(o, o + 32) : null; o += hasExt ? 32 : 0;
  const hasProof = data.readUInt8(o); o += 1;
  const proof_hash = hasProof ? data.slice(o, o + 32) : null; o += hasProof ? 32 : 0;
  const bump = data.readUInt8(o); o += 1;
  return { bettor, accepted_by, legs, stake_usdc, total_odds_bps, created_ts, expires_ts, state, placed_ts, external_ref_hash, proof_hash, bump };
}
