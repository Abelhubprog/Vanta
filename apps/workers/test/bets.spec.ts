import { describe, it, expect } from 'vitest';
import { doFetch, makeEnv } from './setup';

describe('bets', () => {
  it('returns a base64 v0 tx', async () => {
    const res = await doFetch('/bets/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test' },
      body: JSON.stringify({ amount: 1.0, picks: [] })
    }, makeEnv());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(typeof json.txBase64).toBe('string');
    expect(json.txBase64.length).toBeGreaterThan(100);
    expect(json.accounts.payer).toBeTruthy();
  });
});
