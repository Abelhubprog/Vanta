import { Hono } from 'hono';
import { z } from 'zod';
import { jwtVerify, createRemoteJWKSet } from 'jose';

type User = {
  sub: string;
  wallet: string;
  roles?: string[];
  email?: string;
  [k: string]: unknown;
};

export const requireAuth = async (c: any, next: any) => {
  try {
    const hdr = c.req.header('authorization') || '';
    const [, token] = hdr.split(' ');
    if (!token) throw new Error('Missing Authorization: Bearer <token>');

    // Allow local testing with plain wallet header if ALLOW_TEST_JWT === "true"
    if (c.env.ALLOW_TEST_JWT === 'true' && token === 'dev') {
      const devWallet = c.req.header('x-wallet');
      if (!devWallet) throw new Error('x-wallet required for dev mode');
      c.set('user', { sub: 'dev', wallet: devWallet, roles: ['dev'] });
      return await next();
    }

    const JWKS = createRemoteJWKSet(new URL(c.env.DYNAMIC_JWKS_URL));
    const { payload } = await jwtVerify(token, JWKS, { algorithms: ['RS256', 'ES256'] });

    const user: User = {
      sub: String(payload.sub),
      wallet: String((payload as any).wallet || (payload as any).address || ''),
      email: (payload as any).email,
      roles: (payload as any).roles || [],
      ...payload,
    };
    if (!user.wallet) throw new Error('JWT missing wallet claim');
    c.set('user', user);
    await next();
  } catch (e: any) {
    return c.json({ error: 'unauthorized', detail: e?.message || 'auth failed' }, 401);
  }
};

export const route = new Hono()
  .get('/auth/me', requireAuth, (c) => c.json({ ok: true, user: c.get('user') }));

export default route;
