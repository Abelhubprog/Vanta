
import { Connection, PublicKey } from '@solana/web3.js';

export default {
  async scheduled(event: ScheduledEvent, env: any, ctx: ExecutionContext) {
    // Scan D1 for stale placed bets (kickoff + 1h < now AND not resolved)
    const THRESH = 3600;
    const now = Math.floor(Date.now()/1000);
    const rows = await env.DB.prepare(`SELECT bet_pda, placed_ts FROM bets WHERE state='placed' AND (placed_ts + ?) < ? LIMIT 200`)
      .bind(THRESH, now).all();

    for (const r of rows.results || []) {
      // Record incident
      await env.DB.prepare(`INSERT INTO incidents (bet_pda, type, ts) VALUES (?, 'settle_sla_breach', ?)`)
        .bind(r.bet_pda, now).run();
      // Optionally: auto-build `expire_cashout` or `flag_violation` tx -> enqueue to KV/DO for operator to sign
    }
  }
}
