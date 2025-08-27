import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(new URL(`https://app.dynamic.xyz/api/v0/sdk/${process.env.DYNAMIC_ENV_ID}/.well-known/jwks`));

export async function requireAuth(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/,'');
  if (!token) return { error: 'missing token', status: 401 };

  const { payload } = await jwtVerify(token, JWKS, {
    issuer: `dynamic:${process.env.DYNAMIC_ENV_ID}`
  });

  return {
    ok: true,
    user: {
      sub: payload.sub as string,
      email: payload.email as string | undefined,
      wallets: payload.walletPublicKey as string[] | string | undefined,
      roles: payload.roles as string[] | undefined,
    }
  };
}
