export async function onRequestGet({ request, env, user }: any) {
  let profile = await env.DB.prepare('SELECT * FROM users WHERE wallet=?').bind(user.wallets[0]).first();
  if (!profile) {
    await env.DB.prepare('INSERT INTO users (wallet, roles) VALUES (?, ?)').bind(user.wallets[0], user.roles.join(',')).run();
    profile = await env.DB.prepare('SELECT * FROM users WHERE wallet=?').bind(user.wallets[0]).first();
  }
  // Decode role mask
  profile.role_names = decodeRoleMask(profile.roles);
  return new Response(JSON.stringify(profile), { status: 200 });
}

function decodeRoleMask(mask: string) {
  // Example: 'bettor,executor,team,admin' => ['bettor','executor','team','admin']
  return mask.split(',');
}
