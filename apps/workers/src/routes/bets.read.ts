
import { Hono } from 'hono';
import { z } from 'zod';
import { Connection, PublicKey } from '@solana/web3.js';
import { decodeBetSlip } from '../services/layouts';
import { getAtaAddress } from '../services/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';

const route = new Hono()
  .get('/bets/:betPda/live', async (c) => {
    const { betPda } = z.object({ betPda: z.string() }).parse(c.req.param());
    const conn = new Connection(c.env.SOLANA_RPC, 'confirmed');
    const acc = await conn.getAccountInfo(new PublicKey(betPda));
    if (!acc) return c.json({ error: 'not_found' }, 404);
    const bet = decodeBetSlip(Buffer.from(acc.data));
    // compute escrow ATA and balance
    const usdcMint = new PublicKey(c.env.USDC_MINT);
    const escrowAta = getAtaAddress(usdcMint, new PublicKey(betPda));
    const escrowAcc = await conn.getTokenAccountBalance(escrowAta).catch(() => ({ value: { amount: '0' } } as any));
    const stateNames: Record<number, string> = { 0: 'Pending', 1: 'Accepted', 2: 'Placed', 3: 'Resolved', 4: 'Refunded' };
    return c.json({
      bettor: bet.bettor.toBase58(),
      acceptedBy: bet.accepted_by?.toBase58() ?? null,
      stakeUsdc: bet.stake_usdc.toString(),
      totalOddsBps: bet.total_odds_bps.toString(),
      state: bet.state,
      stateName: stateNames[bet.state] || String(bet.state),
      createdTs: Number(bet.created_ts),
      expiresTs: Number(bet.expires_ts),
      placedTs: bet.placed_ts ? Number(bet.placed_ts) : null,
      legs: bet.legs.map(l => ({ pick: l.pick.toBase58(), oddsBps: Number(l.oddsBps), kickoffTs: Number(l.kickoffTs) })),
      escrowAta: escrowAta.toBase58(),
      escrowAmount: escrowAcc.value.amount,
    });
  });

export default route;
