import { mustBeAdmin, startImpersonation, stopImpersonation } from '../rbac';

export async function onRequestPostStart({ request, env, user }: any) {
  mustBeAdmin(user);
  const { teamId } = await request.json();
  const sessionId = await startImpersonation(env, user.wallets[0], teamId);
  return new Response(JSON.stringify({ sessionId }), { status: 200 });
}

export async function onRequestPostStop({ request, env, user }: any) {
  mustBeAdmin(user);
  const { sessionId } = await request.json();
  await stopImpersonation(env, user.wallets[0], sessionId);
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}
