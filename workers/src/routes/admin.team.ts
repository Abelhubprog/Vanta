import { mustBeAdmin } from '../rbac';

export async function onRequestPost({ request, env, user }: any) {
  mustBeAdmin(user);
  const body = await request.json();
  // Insert team_member
  await env.DB.prepare('INSERT INTO team_members (id, wallet, name, is_active, created_by_admin) VALUES (?, ?, ?, 1, ?)')
    .bind(body.id, body.wallet, body.name, user.wallets[0]).run();
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}

export async function onRequestDelete({ request, env, user }: any) {
  mustBeAdmin(user);
  const teamId = request.params.id;
  await env.DB.prepare('UPDATE team_members SET is_active=0 WHERE id=?').bind(teamId).run();
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}
