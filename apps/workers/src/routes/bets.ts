import { Hono } from 'hono';

const route = new Hono()
  .get('/bets', async (c) => {
    const q = await c.env.DB
      .prepare(`SELECT id as bet_pda, user1_address as bettor, amount, total_odds, status, created_at, expires_at FROM bet_requests ORDER BY datetime(created_at) DESC LIMIT 100`)
      .all();
    return c.json({ rows: q.results ?? [] });
  })
  .get('/bets/:betPda', async (c) => {
    const betPda = c.req.param('betPda');
    const row = await c.env.DB.prepare(`SELECT id as bet_pda, user1_address as bettor, amount, total_odds, status, created_at, expires_at FROM bet_requests WHERE id = ? LIMIT 1`).bind(betPda).first();
    if (!row) return c.json({ error: 'not_found' }, 404);
    return c.json(row);
  });

export default route;
