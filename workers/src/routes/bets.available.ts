export async function onRequestGet({ request, env, user }: any) {
  // Only executors
  if (!user.roles?.includes('executor')) return new Response('forbidden', { status: 403 });
  const minStake = Number(new URL(request.url).searchParams.get('minStake') || 0);
  const limit = Number(new URL(request.url).searchParams.get('limit') || 20);
  const bets = await env.DB.prepare('SELECT * FROM bets WHERE status="pending" AND stake>=? LIMIT ?').bind(minStake, limit).all();
  return new Response(JSON.stringify({ bets }), { status: 200 });
}
