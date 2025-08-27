import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from './auth';

type Bindings = { DB: D1Database; ADMIN_PUBKEY?: string };

function isAdmin(c: any) {
  const user = c.get('user');
  if (!user) return false;
  if (user.roles?.includes('admin')) return true;
  if (c.env.ADMIN_PUBKEY && user.wallet === c.env.ADMIN_PUBKEY) return true;
  return false;
}

export const route = new Hono<{ Bindings: Bindings }>()
  .post('/admin/feature-flags', requireAuth, async (c) => {
    if (!isAdmin(c)) return c.json({ error: 'forbidden' }, 403);
    const body = z.object({ key: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }).parse(await c.req.json());
    await c.env.DB.prepare(`INSERT INTO flags (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
      .bind(body.key, JSON.stringify(body.value)).run();
    return c.json({ ok: true });
  })
  .get('/admin/flags', requireAuth, async (c) => {
    if (!isAdmin(c)) return c.json({ error: 'forbidden' }, 403);
    const rows = await c.env.DB.prepare(`SELECT key, value FROM flags`).all();
    return c.json({ rows: rows.results ?? [] });
  });

export default route;
