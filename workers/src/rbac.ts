export function mustBeAdmin(user: any) {
  if (!user?.roles?.includes('admin')) throw new Response('forbidden', { status: 403 });
}

export async function startImpersonation(env: any, adminWallet: string, teamId: string) {
  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO admin_impersonation_sessions (id, admin_wallet, team_member_id) VALUES (?, ?, ?)' 
  ).bind(id, adminWallet, teamId).run();
  return id;
}

export async function stopImpersonation(env: any, adminWallet: string, id: string) {
  await env.DB.prepare(
    'UPDATE admin_impersonation_sessions SET ended_at=CURRENT_TIMESTAMP WHERE id=? AND admin_wallet=?'
  ).bind(id, adminWallet).run();
}

export async function getImpersonation(env: any, adminWallet: string, id?: string) {
  if (!id) return null;
  const row = await env.DB.prepare(
    `SELECT * FROM admin_impersonation_sessions WHERE id=? AND admin_wallet=? AND ended_at IS NULL`
  ).bind(id, adminWallet).first();
  return row || null;
}
