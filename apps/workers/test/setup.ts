import app, { type Env } from '../src/index';

export function makeEnv(): Env {
  // Minimal mocks for DB and others
  const DB = {
    prepare: (sql: string) => ({
      all: async () => ({ results: [
        { id: '2222', sport_type: 'football', market_type: '1x2', odds: 1.95, match_time: '2025-08-11T19:00:00+01:00', team: 'Arsenal vs Chelsea' }
      ] })
    })
  } as unknown as D1Database;
  return {
    DB,
    FRAMES: {} as unknown as R2Bucket,
    KV: {} as unknown as KVNamespace,
    BetRoom: {} as unknown as DurableObjectNamespace,
    ExecutorQueue: {} as unknown as DurableObjectNamespace,
    DYNAMIC_JWKS_URL: 'https://auth.dynamic.xyz/.well-known/jwks.json',
    SOLANA_RPC: 'https://api.devnet.solana.com',
    USDC_MINT: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr',
    FEE_BPS: 250,
    PROGRAM_IDS_JSON: '{}',
    ALLOW_TEST_JWT: true,
  };
}

export async function doFetch(path: string, init?: RequestInit, env?: Env) {
  const req = new Request(`http://localhost${path}`, init);
  return app.fetch(req, env ?? makeEnv(), {} as ExecutionContext);
}
