
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from './auth';

function isAdmin(c: any) {
  const u = c.get('user');
  if (!u) return false;
  if (u.roles?.includes('admin')) return true;
  if (c.env.ADMIN_PUBKEY && u.wallet === c.env.ADMIN_PUBKEY) return true;
  return false;
}

const route = new Hono()
  .post('/admin/update', requireAuth, async (c) => {
    if (!isAdmin(c)) return c.json({ error: 'forbidden' }, 403);
    const body = z.object({ key: z.enum(['fees', 'sla', 'weights', 'pause']), value: z.any() }).parse(await c.req.json());
    await c.env.DB.prepare(`INSERT INTO flags (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`)
      .bind(body.key, JSON.stringify(body.value)).run();
    return c.json({ ok: true });
  });

export default route;
