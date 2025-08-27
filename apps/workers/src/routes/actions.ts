import { Hono } from 'hono';

export const route = new Hono()
  // Minimal Actions directory (extend per Solana Actions spec as needed)
  .get('/.well-known/solana/actions.json', (c) => {
    return c.json({
      rules: [{ path: '/actions/create-bet' }],
    });
  })
  .post('/actions/create-bet', async (c) => {
    // Optionally proxy to /bets/create with same payload;
    // many wallets call Actions to fetch a tx; re-use our route.
    const payload = await c.req.json();
    const url = new URL('/bets/create', new URL(c.req.url).origin).toString();
    const resp = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: c.req.header('authorization') || '' }, body: JSON.stringify(payload) });
    return c.json(await resp.json(), resp.status);
  });

export default route;
