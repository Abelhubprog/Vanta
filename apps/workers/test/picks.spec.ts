import { describe, it, expect } from 'vitest';
import { doFetch, makeEnv } from './setup';

describe('picks', () => {
  it('lists active picks when authorized', async () => {
    const res = await doFetch('/vanta-picks/active', { headers: { Authorization: 'Bearer test' } }, makeEnv());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.items)).toBe(true);
    expect(json.items.length).toBeGreaterThan(0);
  });

  it('returns 401 without auth', async () => {
    const res = await doFetch('/vanta-picks/active');
    expect(res.status).toBe(401);
  });
});
