import { Hono } from 'hono';

const route = new Hono()
  .get('/config', (c) => {
    const ids = (() => { try { return JSON.parse(c.env.PROGRAM_IDS_JSON || '{}'); } catch { return {}; } })();
    return c.json({
      cluster: c.env.ENV || 'dev',
      usdcMint: c.env.USDC_MINT,
      bettingProgramId: c.env.BETTING_PROGRAM_ID,
      executorStakingProgramId: (c as any).env.EXECUTOR_STAKING_PROGRAM_ID || null,
      programIds: ids,
      feeBps: c.env.FEE_BPS,
      picksPublic: (c.env as any).ALLOW_PICKS_PUBLIC === 'true',
    });
  });

export default route;

