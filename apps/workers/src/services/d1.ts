import type { Env } from '../index';

export async function listActivePicks(env: Env) {
  const stmt = env.DB.prepare(
    `SELECT id, sport_type, market_type, odds, match_time, json_extract(match_data,'$.team') as team
     FROM vanta_picks WHERE result='pending' ORDER BY created_at DESC LIMIT 50`
  );
  const { results } = await stmt.all();
  return results ?? [];
}
