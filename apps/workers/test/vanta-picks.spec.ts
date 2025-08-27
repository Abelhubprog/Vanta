import { describe, it, expect } from 'vitest';
// @ts-expect-error - CF worker default export shape
import worker from '../src/index';

function envWithPicks(items: any[]): any {
  return {
    DB: {
      prepare: () => ({
        all: async () => ({ results: items })
      })
    },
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

describe('vanta-picks/active', () => {
  it('returns items array with expected shape', async () => {
    const env = envWithPicks([
      { id: 'p1', sport_type: 'football', market_type: '1x2', odds: 1.9, match_time: '2025-01-01T00:00:00Z', match_data: '{"team":"A vs B"}' },
    ]);
    const req = new Request('http://localhost/vanta-picks/active', { headers: { authorization: 'Bearer test' } });
    const res = await worker.fetch(req, env, {} as any);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.items)).toBe(true);
    expect(json.items[0]).toHaveProperty('team');
  });
});
