import { Hono } from 'hono';
import { requireAuth } from './auth';

const route = new Hono()
  .get('/vanta-picks/active', requireAuth, async (c) => {
    // Optional gating: allow public via env flag
    const allowPublic = c.env.ALLOW_PICKS_PUBLIC === 'true';
    if (!allowPublic) {
      const minStakeRow = await c.env.DB.prepare(`SELECT value FROM flags WHERE key='access_min_stake_usdc'`).all();
      const minStake = minStakeRow.results && minStakeRow.results[0] ? Number(minStakeRow.results[0].value || 0) : 0;
      // TODO: integrate on-chain stake snapshot; for now, if minStake > 0, deny unless admin role
      const u = c.get('user');
      const isAdmin = Array.isArray(u?.roles) && u.roles.includes('admin');
      if (minStake > 0 && !isAdmin) {
        return c.json({ error: 'forbidden', reason: 'stake_required' }, 403);
      }
    }
    const q = await c.env.DB.prepare(`
      SELECT id, sport_type, market_type, odds, match_time, match_data
      FROM vanta_picks
      WHERE result = 'pending'
      ORDER BY datetime(match_time) ASC
      LIMIT 50
    `).all();
    const items = (q.results ?? []).map((r: any) => ({
      id: String(r.id ?? crypto.randomUUID()),
      sport_type: r.sport_type ?? 'unknown',
      market_type: r.market_type ?? 'odds',
      odds: Number(r.odds ?? 0),
      match_time: r.match_time ?? new Date().toISOString(),
      team: (() => { try { const md = JSON.parse(r.match_data || '{}'); return md.team || md.match || 'Match'; } catch { return 'Match'; } })(),
    }));
    return c.json({ items });
  });

export default route;
