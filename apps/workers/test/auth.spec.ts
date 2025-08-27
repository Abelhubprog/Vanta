import { describe, it, expect } from 'vitest';
// @ts-expect-error - CF worker default export shape
import worker from '../src/index';

function baseEnv(overrides: Partial<Record<string, any>> = {}): any {
  return {
    DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }) }) }) },
    FRAMES: {},
    KV: { get: async () => null, put: async () => void 0 },
    BetRoom: { idFromName: () => ({}), get: () => ({ fetch: async () => new Response('OK') }) },
    ExecutorQueue: { idFromName: () => ({}), get: () => ({ fetch: async () => new Response('OK') }) },
    DYNAMIC_JWKS_URL: 'https://auth.dynamic.xyz/.well-known/jwks.json',
    SOLANA_RPC: 'https://api.devnet.solana.com',
    USDC_MINT: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr',
    BETTING_PROGRAM_ID: '11111111111111111111111111111111',
    PROGRAM_IDS_JSON: '{}',
    FEE_BPS: 250,
    ALLOW_TEST_JWT: 'true',
    SENTRY_DSN: '',
    ENV: 'test',
    ...overrides,
  };
}

describe('auth.verify', () => {
  it('returns profile for test token when allowed', async () => {
    const env = baseEnv();
    const req = new Request('http://localhost/auth/verify', { headers: { authorization: 'Bearer test' } });
    const res = await worker.fetch(req, env, {} as any);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok ?? json.user).toBeDefined();
  });

  it('denies without token', async () => {
    const env = baseEnv();
    const req = new Request('http://localhost/auth/verify');
    const res = await worker.fetch(req, env, {} as any);
    expect(res.status).toBe(401);
  });
});

