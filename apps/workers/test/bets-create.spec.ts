import { describe, it, expect } from 'vitest';
// @ts-expect-error - CF worker default export shape
import worker from '../src/index';

function baseEnv(): any {
  return {
    DB: { prepare: () => ({ all: async () => ({ results: [] }) }) },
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
  };
}

describe('/bets/create', () => {
  it('requires auth', async () => {
    const req = new Request('http://localhost/bets/create', { method: 'POST', body: JSON.stringify({}) });
    const res = await worker.fetch(req, baseEnv(), {} as any);
    expect(res.status).toBe(401);
  });

  it('returns txBase64 on valid payload', async () => {
    const payload = {
      betId: 123,
      stakeUsdc: 1_000_000,
      totalOddsBps: 12000,
      legs: [{ pick: '11111111111111111111111111111111', oddsBps: 12000, kickoffTs: Math.floor(Date.now() / 1000) + 3600 }],
      expiresTs: Math.floor(Date.now() / 1000) + 1800,
    };
    const req = new Request('http://localhost/bets/create', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const res = await worker.fetch(req, baseEnv(), {} as any);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(typeof json.txBase64).toBe('string');
    // quick decode sanity
    const buf = Buffer.from(json.txBase64, 'base64');
    expect(buf.length).toBeGreaterThan(0);
  });
});

