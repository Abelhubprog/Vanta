import { Hono } from 'hono';
import { z } from 'zod';

type Bindings = { FRAMES: R2Bucket };

const schema = z.object({
  betPda: z.string(),
  stakeUsdc: z.number().int().positive(),
  totalOddsBps: z.number().int().min(10000),
  ts: z.number().int().positive(),
});

function receiptSVG(p: z.infer<typeof schema>) {
  const odds = (p.totalOddsBps / 10000).toFixed(2);
  const stake = (p.stakeUsdc / 1_000_000).toFixed(2); // if USDC 6dp
  const date = new Date(p.ts * 1000).toISOString();
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="628">
  <rect width="100%" height="100%" fill="#0b1220"/>
  <text x="60" y="120" fill="#ffffff" font-size="48" font-family="Inter,system-ui">BetVanta Receipt</text>
  <text x="60" y="220" fill="#9fb3c8" font-size="28">Bet PDA: ${p.betPda}</text>
  <text x="60" y="280" fill="#9fb3c8" font-size="28">Stake: ${stake} USDC</text>
  <text x="60" y="340" fill="#9fb3c8" font-size="28">Total Odds: ${odds}x</text>
  <text x="60" y="400" fill="#9fb3c8" font-size="28">Created: ${date}</text>
  <text x="60" y="520" fill="#4dd0e1" font-size="22">betvanta.app • on-chain, escrowed, verifiable</text>
</svg>`;
}

export const route = new Hono<{ Bindings: Bindings }>()
  .post('/frames/generate', async (c) => {
    const body = schema.parse(await c.req.json());
    const key = `frames/${body.betPda}.svg`;
    await c.env.FRAMES.put(key, receiptSVG(body), {
      httpMetadata: { contentType: 'image/svg+xml' },
    });
    return c.json({ ok: true, key });
  });

export default route;
