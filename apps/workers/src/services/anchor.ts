
import { PublicKey, TransactionInstruction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID } from '@solana/spl-token';
import crypto from 'crypto';

export function deriveBetPda(bettor: PublicKey, betId: bigint, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('bet'), bettor.toBuffer(), toU64LE(betId)], programId);
  return pda;
}
export function deriveBetPdaBySeed(bettor: PublicKey, clientSeed: Uint8Array, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('bet'), bettor.toBuffer(), Buffer.from(clientSeed)], programId);
  return pda;
}
export function derivePlatformPda(programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('platform')], programId);
  return pda;
}
export function deriveCashoutPda(bet: PublicKey, nonce: bigint, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('cashout'), bet.toBuffer(), toU64LE(nonce)], programId);
  return pda;
}
export function deriveTipsterPda(owner: PublicKey, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('tipster'), owner.toBuffer()], programId);
  return pda;
}
export function derivePickPda(tipster: PublicKey, nonce: bigint, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('pick'), tipster.toBuffer(), toU64LE(nonce)], programId);
  return pda;
}
export function deriveExecutorPda(owner: PublicKey, programId: PublicKey) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('executor'), owner.toBuffer()], programId);
  return pda;
}
export function getAtaAddress(mint: PublicKey, owner: PublicKey) {
  return getAssociatedTokenAddressSync(mint, owner, true, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
}
export function sha256(buf: Uint8Array) {
  return new Uint8Array(crypto.createHash('sha256').update(buf).digest());
}
export function anchorDiscriminator(name: string) {
  return sha256(Buffer.from(`global:${name}`)).slice(0, 8);
}
export function toU64LE(n: bigint) { const b = Buffer.alloc(8); b.writeBigUInt64LE(n); return b; }
export function toI64LE(n: bigint) { const b = Buffer.alloc(8); b.writeBigInt64LE(n); return b; }
export function toU16LE(n: number) { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }
export function toBytes32(hexOrB58: string) {
  if (hexOrB58.startsWith('0x') || /^[0-9a-fA-F]{64}$/.test(hexOrB58)) {
    const h = hexOrB58.startsWith('0x') ? hexOrB58.slice(2) : hexOrB58;
    return Buffer.from(h, 'hex');
  }
  const bs58 = require('bs58');
  return Buffer.from(bs58.decode(hexOrB58));
}
export function encodeVecU8(bytes: Uint8Array) { const len = Buffer.alloc(4); len.writeUInt32LE(bytes.length); return Buffer.concat([len, Buffer.from(bytes)]); }

type Leg = { pick: PublicKey; oddsBps: bigint; kickoffTs: bigint };

function encodeVecLeg(legs: Leg[]): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32LE(legs.length);
  const chunks: Buffer[] = [len];
  for (const l of legs) {
    chunks.push(Buffer.from(l.pick.toBuffer()));
    chunks.push(toU64LE(l.oddsBps));
    chunks.push(toI64LE(l.kickoffTs));
  }
  return Buffer.concat(chunks);
}

export function ixCreateBet(programId: PublicKey, args: {
  bettor: PublicKey;
  betId: bigint;
  usdcMint: PublicKey;
  bettorUsdc: PublicKey;
  legs: { pick: string; oddsBps: number; kickoffTs: number }[];
  stakeUsdc: bigint;
  totalOddsBps: bigint;
  expiresTs: bigint;
}) {
  const betPda = deriveBetPda(args.bettor, args.betId, programId);
  const escrowUsdc = getAtaAddress(args.usdcMint, betPda);
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('create_bet')),
    toU64LE(args.betId),
    encodeVecLeg(args.legs.map(l => ({
      pick: new PublicKey(l.pick),
      oddsBps: BigInt(l.oddsBps),
      kickoffTs: BigInt(l.kickoffTs),
    }))),
    toU64LE(args.stakeUsdc),
    toU64LE(args.totalOddsBps),
    toI64LE(args.expiresTs),
  ]);
  const keys = [
    { pubkey: args.bettor, isSigner: true, isWritable: true },
    { pubkey: betPda, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: escrowUsdc, isSigner: false, isWritable: true },
    { pubkey: args.bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

// New: match Anchor program methods in programs/anchor/programs/betting
export function ixCreateBetRequest(programId: PublicKey, args: {
  bettor: PublicKey;
  usdcMint: PublicKey;
  bettorUsdc: PublicKey;
  clientSeed: Uint8Array; // 8-32 bytes
  stakeUsdc: bigint;
  totalOddsBps: bigint;
  expiresTs: bigint;
}) {
  const platform = derivePlatformPda(programId);
  const betPda = deriveBetPdaBySeed(args.bettor, args.clientSeed, programId);
  const escrowUsdc = getAtaAddress(args.usdcMint, betPda);
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('create_bet_request')),
    toU64LE(args.stakeUsdc),
    toU64LE(args.totalOddsBps),
    toI64LE(args.expiresTs),
    encodeVecU8(args.clientSeed),
  ]);
  const keys = [
    { pubkey: platform, isSigner: false, isWritable: false },
    { pubkey: args.bettor, isSigner: true, isWritable: true },
    { pubkey: betPda, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: escrowUsdc, isSigner: false, isWritable: true },
    { pubkey: args.bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return { ix: new TransactionInstruction({ programId, keys, data }), betPda, escrowUsdc };
}

export function ixAcceptBetRequest(programId: PublicKey, args: { executor: PublicKey; bet: PublicKey }) {
  const platform = derivePlatformPda(programId);
  const data = Buffer.from(anchorDiscriminator('accept_bet_request'));
  const keys = [
    { pubkey: platform, isSigner: false, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: args.executor, isSigner: true, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixResolveBet(programId: PublicKey, args: {
  platform: PublicKey;
  bet: PublicKey;
  usdcMint: PublicKey;
  escrowAta: PublicKey;
  bettorUsdc: PublicKey;
  executorUsdc: PublicKey;
  platformFeeAta: PublicKey;
  win: boolean;
}) {
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('resolve_bet')),
    Buffer.from([args.win ? 1 : 0]),
  ]);
  const keys = [
    { pubkey: args.platform, isSigner: false, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: args.escrowAta, isSigner: false, isWritable: true },
    { pubkey: args.bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: args.executorUsdc, isSigner: false, isWritable: true },
    { pubkey: args.platformFeeAta, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixAcceptBet(programId: PublicKey, args: { executor: PublicKey; bet: PublicKey }) {
  const data = Buffer.from(anchorDiscriminator('accept_bet'));
  const keys = [
    { pubkey: args.executor, isSigner: true, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixConfirmPlacement(programId: PublicKey, args: {
  executor: PublicKey; bet: PublicKey; externalRefHash: Uint8Array; proofHash?: Uint8Array;
}) {
  const hasProof = args.proofHash ? 1 : 0;
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('confirm_external_placement')),
    Buffer.from(args.externalRefHash),
    Buffer.from([hasProof]),
    hasProof ? Buffer.from(args.proofHash!) : Buffer.alloc(0)
  ]);
  const keys = [
    { pubkey: args.executor, isSigner: true, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixCashoutOpen(programId: PublicKey, args: {
  maker: PublicKey; bet: PublicKey; nonce: bigint; amount: bigint; expiresTs: bigint; variant: 'request' | 'offer';
}) {
  const disc = anchorDiscriminator(args.variant === 'request' ? 'request_cashout' : 'offer_cashout');
  const offerPda = deriveCashoutPda(args.bet, args.nonce, programId);
  const data = Buffer.concat([
    Buffer.from(disc),
    toU64LE(args.nonce),
    toU64LE(args.amount),
    toI64LE(args.expiresTs),
  ]);
  const keys = [
    { pubkey: args.maker, isSigner: true, isWritable: true },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: offerPda, isSigner: false, isWritable: true },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return { ix: new TransactionInstruction({ programId, keys, data }), offerPda };
}

export function ixCashoutAccept(programId: PublicKey, args: {
  counterparty: PublicKey; bet: PublicKey; offer: PublicKey; usdcMint: PublicKey; bettor: PublicKey;
}) {
  const data = Buffer.from(anchorDiscriminator('accept_cashout'));
  const escrow = getAtaAddress(args.usdcMint, args.bet);
  const bettorUsdc = getAtaAddress(args.usdcMint, args.bettor);
  const keys = [
    { pubkey: args.counterparty, isSigner: true, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: args.offer, isSigner: false, isWritable: true },
    { pubkey: escrow, isSigner: false, isWritable: true },
    { pubkey: bettorUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixCashoutExpire(programId: PublicKey, args: { offer: PublicKey }) {
  const data = Buffer.from(anchorDiscriminator('expire_cashout'));
  const keys = [{ pubkey: args.offer, isSigner: false, isWritable: true }];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixSettleBet(programId: PublicKey, args: {
  authority: PublicKey; bet: PublicKey; usdcMint: PublicKey;
  bettor: PublicKey; platformTreasury: PublicKey; tipsterTreasury: PublicKey; executorTreasury: PublicKey;
  outcome: number; payoutToBettor: bigint; pf: number; tf: number; ef: number;
}) {
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('settle_bet')),
    Buffer.from([args.outcome]),
    toU64LE(args.payoutToBettor),
    toU16LE(args.pf),
    toU16LE(args.tf),
    toU16LE(args.ef),
  ]);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: false },
    { pubkey: args.bet, isSigner: false, isWritable: true },
    { pubkey: getAtaAddress(args.usdcMint, args.bet), isSigner: false, isWritable: true },
    { pubkey: getAtaAddress(args.usdcMint, args.bettor), isSigner: false, isWritable: true },
    { pubkey: args.platformTreasury, isSigner: false, isWritable: true },
    { pubkey: args.tipsterTreasury, isSigner: false, isWritable: true },
    { pubkey: args.executorTreasury, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixTipsterInit(programId: PublicKey, args: { authority: PublicKey; exposureBps: number }) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('init_tipster')), toU16LE(args.exposureBps)]);
  const tipster = deriveTipsterPda(args.authority, programId);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: true },
    { pubkey: tipster, isSigner: false, isWritable: true },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return { ix: new TransactionInstruction({ programId, keys, data }), tipster };
}

export function ixTipsterBondDeposit(programId: PublicKey, args: {
  authority: PublicKey; vantaMint: PublicKey; userVanta: PublicKey;
}) {
  const data = Buffer.from(anchorDiscriminator('bond_deposit'));
  const tipster = deriveTipsterPda(args.authority, programId);
  const bondVault = getAtaAddress(args.vantaMint, tipster);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: true },
    { pubkey: tipster, isSigner: false, isWritable: true },
    { pubkey: args.vantaMint, isSigner: false, isWritable: false },
    { pubkey: bondVault, isSigner: false, isWritable: true },
    { pubkey: args.userVanta, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixTipsterBondWithdraw(programId: PublicKey, args: {
  authority: PublicKey; vantaMint: PublicKey; userVanta: PublicKey;
  amount: bigint;
}) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('bond_withdraw')), toU64LE(args.amount)]);
  const tipster = deriveTipsterPda(args.authority, programId);
  const bondVault = getAtaAddress(args.vantaMint, tipster);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: true },
    { pubkey: tipster, isSigner: false, isWritable: true },
    { pubkey: args.vantaMint, isSigner: false, isWritable: false },
    { pubkey: bondVault, isSigner: false, isWritable: true },
    { pubkey: args.userVanta, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixPostPick(programId: PublicKey, args: {
  authority: PublicKey; oddsBps: number; kickoffTs: bigint; marketHash: Uint8Array; nonce: bigint;
}) {
  const data = Buffer.concat([
    Buffer.from(anchorDiscriminator('post_pick')),
    toU64LE(BigInt(args.oddsBps)),
    toI64LE(args.kickoffTs),
    Buffer.from(args.marketHash),
    toU64LE(args.nonce),
  ]);
  const tipster = deriveTipsterPda(args.authority, programId);
  const pick = derivePickPda(tipster, args.nonce, programId);
  const keys = [
    { pubkey: args.authority, isSigner: true, isWritable: true },
    { pubkey: tipster, isSigner: false, isWritable: true },
    { pubkey: pick, isSigner: false, isWritable: true },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return { ix: new TransactionInstruction({ programId, keys, data }), pick };
}

export function ixExecutorRegister(programId: PublicKey, args: { executor: PublicKey }) {
  const data = Buffer.from(anchorDiscriminator('register'));
  const profile = deriveExecutorPda(args.executor, programId);
  const keys = [
    { pubkey: args.executor, isSigner: true, isWritable: true },
    { pubkey: profile, isSigner: false, isWritable: true },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return { ix: new TransactionInstruction({ programId, keys, data }), profile };
}

export function ixExecutorDepositUsdc(programId: PublicKey, args: {
  executor: PublicKey; usdcMint: PublicKey; userUsdc: PublicKey;
}) {
  const data = Buffer.from(anchorDiscriminator('deposit_usdc'));
  const profile = deriveExecutorPda(args.executor, programId);
  const vault = getAtaAddress(args.usdcMint, profile);
  const keys = [
    { pubkey: args.executor, isSigner: true, isWritable: true },
    { pubkey: profile, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: vault, isSigner: false, isWritable: true },
    { pubkey: args.userUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixExecutorWithdrawUsdc(programId: PublicKey, args: {
  executor: PublicKey; usdcMint: PublicKey; userUsdc: PublicKey;
  amount: bigint;
}) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('withdraw_usdc')), toU64LE(args.amount)]);
  const profile = deriveExecutorPda(args.executor, programId);
  const vault = getAtaAddress(args.usdcMint, profile);
  const keys = [
    { pubkey: args.executor, isSigner: true, isWritable: true },
    { pubkey: profile, isSigner: false, isWritable: true },
    { pubkey: args.usdcMint, isSigner: false, isWritable: false },
    { pubkey: vault, isSigner: false, isWritable: true },
    { pubkey: args.userUsdc, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}

export function ixStakeVanta(programId: PublicKey, args: {
  staker: PublicKey; vantaMint: PublicKey;
  userVanta: PublicKey; poolVanta: PublicKey; pool: PublicKey;
  amount: bigint;
}) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('stake')), toU64LE(args.amount)]);
  const keys = [
    { pubkey: args.staker, isSigner: true, isWritable: true },
    { pubkey: args.pool, isSigner: false, isWritable: true },
    { pubkey: args.poolVanta, isSigner: false, isWritable: true },
    { pubkey: args.userVanta, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: new PublicKey('11111111111111111111111111111111'), isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}
export function ixClaimVanta(programId: PublicKey, args: {
  staker: PublicKey; pool: PublicKey; poolReward: PublicKey; userReward: PublicKey;
}) {
  const data = Buffer.from(anchorDiscriminator('claim'));
  const keys = [
    { pubkey: args.staker, isSigner: true, isWritable: true },
    { pubkey: args.pool, isSigner: false, isWritable: true },
    { pubkey: args.poolReward, isSigner: false, isWritable: true },
    { pubkey: args.userReward, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}
export function ixUnstakeVanta(programId: PublicKey, args: {
  staker: PublicKey; pool: PublicKey; poolVanta: PublicKey; userVanta: PublicKey; poolReward: PublicKey; userReward: PublicKey;
  amount: bigint;
}) {
  const data = Buffer.concat([Buffer.from(anchorDiscriminator('unstake')), toU64LE(args.amount)]);
  const keys = [
    { pubkey: args.staker, isSigner: true, isWritable: true },
    { pubkey: args.pool, isSigner: false, isWritable: true },
    { pubkey: args.poolVanta, isSigner: false, isWritable: true },
    { pubkey: args.userVanta, isSigner: false, isWritable: true },
    { pubkey: args.poolReward, isSigner: false, isWritable: true },
    { pubkey: args.userReward, isSigner: false, isWritable: true },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];
  return new TransactionInstruction({ programId, keys, data });
}
