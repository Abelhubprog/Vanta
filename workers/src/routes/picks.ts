import { getImpersonation, mustBeAdmin } from '../rbac';

export async function onRequestPost({ request, env, user }: any) {
  const imp = await getImpersonation(env, user.wallets[0], request.headers.get('x-impersonation-id') || undefined);
  const { teamId, match_data, sport_type, market_type, odds, match_time } = await request.json();
  // Allow if team owner or admin impersonating
  const isTeamOwner = await isUserOwnerOfTeam(env, user, teamId); // implement this
  const allowed = isTeamOwner || (imp && imp.team_member_id === teamId);
  if (!allowed) return new Response('forbidden', { status: 403 });
  await env.DB.prepare(`INSERT INTO vanta_picks (id, team_member_id, match_data, sport_type, market_type, odds, match_time, result) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`)
    .bind(crypto.randomUUID(), teamId, match_data, sport_type, market_type, odds, match_time).run();
  await log(env, user, imp, 'pick.create', 'vanta_pick', null, { after: { match_data, market_type, odds } });
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}

export async function onRequestPatch({ request, env, user }: any) {
  const pickId = request.params.id;
  const imp = await getImpersonation(env, user.wallets[0], request.headers.get('x-impersonation-id') || undefined);
  // Load pick, enforce same-team or admin-as-team, then update fields
  await env.DB.prepare('UPDATE vanta_picks SET market_type=?, odds=?, result=? WHERE id=?')
    .bind(request.body.market_type, request.body.odds, request.body.result, pickId).run();
  await log(env, user, imp, 'pick.update', 'vanta_pick', pickId, {/* diff */});
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}

export async function onRequestDelete({ request, env, user }: any) {
  const pickId = request.params.id;
  const imp = await getImpersonation(env, user.wallets[0], request.headers.get('x-impersonation-id') || undefined);
  await env.DB.prepare('UPDATE vanta_picks SET archived_at=CURRENT_TIMESTAMP WHERE id=?').bind(pickId).run();
  await log(env, user, imp, 'pick.archive', 'vanta_pick', pickId, null);
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}
