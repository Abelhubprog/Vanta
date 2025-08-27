import { Hono } from 'hono';
import { requireAuth } from './auth';

export const route = new Hono()
  .get('/auth/verify', requireAuth, (c) => c.json({ ok: true, user: c.get('user') }));

export default route;
