import { createRemoteJWKSet, jwtVerify, JWTPayload } from 'jose';
import type { Env } from '../index';

export type UserProfile = { wallet: string; email?: string; roles: string[] };

const cache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function verifyJWT(env: Env, token: string): Promise<UserProfile> {
  if (env.ALLOW_TEST_JWT && token === 'test') {
    return { wallet: 'TestWallet1111111111111111111111111111111111', roles: ['bettor'] };
  }
  const url = env.DYNAMIC_JWKS_URL;
  let jwks = cache.get(url);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(url));
    cache.set(url, jwks);
  }
  const verifyOpts: any = {};
  const aud = (env as any).DYNAMIC_JWT_AUDIENCE;
  const iss = (env as any).DYNAMIC_JWT_ISSUER;
  if (aud) verifyOpts.audience = aud;
  if (iss) verifyOpts.issuer = iss;
  const { payload } = await jwtVerify(token, jwks, verifyOpts);
  return mapPayloadToUser(payload);
}

function mapPayloadToUser(payload: JWTPayload): UserProfile {
  const wallet = String(payload.sub || payload['wallet'] || '');
  const email = typeof payload.email === 'string' ? payload.email : undefined;
  const roles: string[] = Array.isArray(payload['roles']) ? (payload['roles'] as string[]) : [];
  if (!wallet) throw new Error('JWT missing wallet subject');
  return { wallet, email, roles };
}
