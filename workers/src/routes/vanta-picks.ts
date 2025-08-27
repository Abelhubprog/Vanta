export async function onRequestGet({ request, env, user }: any) {
  // Whitelist check: staked >= MIN_VANTA_STAKE_USDC
  const stake = await getUserStake(user.wallets[0], env.ACCESS_PROGRAM_ID);
  if (stake < (env.MIN_VANTA_STAKE_USDC || 100)) return new Response('forbidden', { status: 403 });
  // Only active picks
  const picks = await env.DB.prepare('SELECT * FROM vanta_picks WHERE archived_at IS NULL ORDER BY match_time ASC').all();
  return new Response(JSON.stringify({ picks }), { status: 200 });
}
