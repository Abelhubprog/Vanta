
// apps/workers/tests/bets.create.test.ts
import { describe, it, expect } from 'vitest';
import { anchorDiscriminator } from '../src/services/anchor';

describe('encoder sanity', () => {
  it('anchor discriminator is 8 bytes', () => {
    const d = anchorDiscriminator('create_bet');
    expect(d.byteLength).toBe(8);
  });
});
