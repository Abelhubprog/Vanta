import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import { createMint, getAssociatedTokenAddress, getOrCreateAssociatedTokenAccount, mintTo, TOKEN_PROGRAM_ID } from '@solana/spl-token';

describe('betting', () => {
  const provider = anchor.AnchorProvider.local();
  anchor.setProvider(provider);
  // @ts-ignore - anchor typegen outputs at build
  const program = anchor.workspace.Betting as Program;

  it('create → accept → resolve (escrow flow)', async () => {
    const conn = provider.connection;
    const payer = provider.wallet.publicKey;
    // Create a local USDC mint (6 decimals)
    const usdcMint = await createMint(conn, provider.wallet.payer, payer, null, 6);
    const [platformPda] = PublicKey.findProgramAddressSync([Buffer.from('platform')], program.programId);
    await program.methods.initializePlatform(250, usdcMint).accounts({
      platform: platformPda,
      authority: payer,
      systemProgram: SystemProgram.programId,
    }).rpc();

    // Create bettor/executor wallets and ATAs
    const bettor = Keypair.generate();
    const executor = Keypair.generate();
    await conn.confirmTransaction(await conn.requestAirdrop(bettor.publicKey, 1e9));
    await conn.confirmTransaction(await conn.requestAirdrop(executor.publicKey, 1e9));
    const bettorAta = await getOrCreateAssociatedTokenAccount(conn, provider.wallet.payer, usdcMint, bettor.publicKey);
    const executorAta = await getOrCreateAssociatedTokenAccount(conn, provider.wallet.payer, usdcMint, executor.publicKey);
    const platformFeeAta = await getOrCreateAssociatedTokenAccount(conn, provider.wallet.payer, usdcMint, payer);

    // Mint 5 USDC to bettor
    await mintTo(conn, provider.wallet.payer, usdcMint, bettorAta.address, payer, 5_000_000);

    // Prepare bet PDA and escrow ATA
    const id = 'test-' + Date.now();
    const clientSeed = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))).slice(0, 16);
    const [betPda] = PublicKey.findProgramAddressSync([Buffer.from('bet'), bettor.publicKey.toBuffer(), clientSeed], program.programId);
    const escrowAta = await getAssociatedTokenAddress(usdcMint, betPda, true);

    // Create bet request (1 USDC)
    await program.methods.createBetRequest(new anchor.BN(1_000_000), 0, new anchor.BN(Math.floor(Date.now()/1000)+600), Array.from(clientSeed) as any)
      .accounts({
        platform: platformPda,
        bet: betPda,
        escrowAta,
        bettor: bettor.publicKey,
        bettorUsdcAta: bettorAta.address,
        usdcMint,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: anchor.spl.AssociatedToken.ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([bettor])
      .rpc();

    // Accept bet
    await program.methods.acceptBetRequest().accounts({
      platform: platformPda,
      bet: betPda,
      executor: executor.publicKey,
    }).signers([executor]).rpc();

    // Resolve win: payout principal - fee to bettor, fee to platform
    await program.methods.resolveBet(true).accounts({
      platform: platformPda,
      bet: betPda,
      escrowAta,
      bettorUsdcAta: bettorAta.address,
      executorUsdcAta: executorAta.address,
      platformFeeAta: platformFeeAta.address,
      usdcMint,
      tokenProgram: TOKEN_PROGRAM_ID,
    }).signers([executor]).rpc();

    // Basic balance sanity: bettor >= 5_000_000 - fee (returned) ; executor unchanged ; platform got fee
    const refreshedBettor = await conn.getTokenAccountBalance(bettorAta.address);
    const refreshedExec = await conn.getTokenAccountBalance(executorAta.address);
    const refreshedPlat = await conn.getTokenAccountBalance(platformFeeAta.address);
    expect(Number(refreshedExec.value.amount)).toBe(0);
    expect(Number(refreshedPlat.value.amount)).toBeGreaterThan(0);
    expect(Number(refreshedBettor.value.amount)).toBeGreaterThan(4_700_000);
  });
});
