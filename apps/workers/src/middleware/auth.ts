import type { Env } from '../index';
import type { UserProfile } from '../services/jwt';
import { verifyJWT } from '../services/jwt';
import { createMiddleware } from 'hono/factory';

export const requireAuth = createMiddleware<{ Bindings: Env; Variables: { user: UserProfile } }>(async (c, next) => {
  const auth = c.req.header('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return c.json({ error: 'missing token' }, 401);
  try {
    const profile = await verifyJWT(c.env, token);
    c.set('user', profile);
  } catch (e) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  await next();
});
