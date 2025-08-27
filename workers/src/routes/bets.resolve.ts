import { ixSettleBet } from '../services/anchor';

export async function onRequestPost({ request, env }: any) {
  // Validate input, fetch BetSlip, map outcome, build settle_bet instruction
  const { betId, outcome } = await request.json();
  // ...fetch and decode BetSlip, map outcome
  const tx = await ixSettleBet(betId, outcome);
  return new Response(JSON.stringify({ tx }), { status: 200 });
}
