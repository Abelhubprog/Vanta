import { Env } from '../schemas/env';
import { getAccessPDA, buildGrantAccessTx } from '../services/anchor';

export async function onRequestPost({ request, env }: { request: Request, env: Env }) {
  // POST /access/grant
  const { wallet, amount, tier } = await request.json();
  const tx = await buildGrantAccessTx(wallet, amount, tier, env.ACCESS_PROGRAM_ID);
  return new Response(JSON.stringify({ tx }), { status: 200, headers: { 'content-type': 'application/json' } });
}

export async function onRequestGet({ request, env }: { request: Request, env: Env }) {
  // GET /access/me
  const wallet = new URL(request.url).searchParams.get('wallet');
  const pda = getAccessPDA(wallet, env.ACCESS_PROGRAM_ID);
  // fetch access account from chain (pseudo-code)
  const access = await fetchAccessAccount(pda);
  return new Response(JSON.stringify(access), { status: 200, headers: { 'content-type': 'application/json' } });
}
