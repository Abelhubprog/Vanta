import { Hono } from 'hono';
import { cors } from 'hono/cors';
import * as Sentry from '@sentry/cloudflare';
import { errorHandler } from './middleware/error';
import { tracing } from './middleware/tracing';

// Route modules (each exports default `Hono` instance)
import actions from './routes/actions';
import admin from './routes/admin';
import auth from './routes/auth';
import authVerify from './routes/auth.verify';
import betsCreate from './routes/bets.create';
import betsAccept from './routes/bets.accept';
import betsResolve from './routes/bets.resolve';
import bets from './routes/bets';
import betsRead from './routes/bets.read';
import frames from './routes/frames.generate';
import picks from './routes/picks';
import vantaPicks from './routes/vanta-picks';
import executorCollateral from './routes/executor.collateral';
import platform from './routes/platform';
import config from './routes/config';

export type Env = {
  DB: D1Database;
  FRAMES: R2Bucket;
  KV: KVNamespace;
  BetRoom: DurableObjectNamespace;
  ExecutorQueue: DurableObjectNamespace;

  // Chain & auth
  DYNAMIC_JWKS_URL: string;
  SOLANA_RPC: string;
  USDC_MINT: string;
  BETTING_PROGRAM_ID: string;
  PROGRAM_IDS_JSON: string; // if you load multiple IDs, keep as JSON string
  EXECUTOR_STAKING_PROGRAM_ID?: string;

  // App config
  FEE_BPS: number;
  ALLOW_TEST_JWT?: string; // "true" to allow non-verified tokens in dev
  SENTRY_DSN?: string;
  ENV?: string;

  // Optional treasuries for settle
  PLATFORM_TREASURY_USDC?: string;
  TIPSTER_TREASURY_USDC?: string;
  EXECUTOR_TREASURY_USDC?: string;

  // Optional admin
  ADMIN_PUBKEY?: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', cors());
app.use('*', tracing);
app.use('*', errorHandler);

app.get('/health', (c) => c.json({ ok: true, env: c.env.ENV ?? 'dev' }));

// Mount routes
app.route('/', actions);
app.route('/', admin);
app.route('/', auth);
app.route('/', authVerify);
app.route('/', betsCreate);
app.route('/', betsAccept);
app.route('/', betsResolve);
app.route('/', bets);
app.route('/', betsRead);
app.route('/', frames);
app.route('/', picks);
app.route('/', vantaPicks);
app.route('/', executorCollateral);
app.route('/', platform);
app.route('/', config);

// WebSocket to bet room (Durable Object)
app.get('/ws/bets/:id', async (c) => {
  const id = c.req.param('id');
  const ns = c.env.BetRoom;
  const stub = ns.get(ns.idFromName(id));
  return stub.fetch(c.req.raw);
});

// PII masking for Sentry
function maskPII(input: string): string {
  return input.replace(/[1-9A-HJ-NP-Za-km-z]{32,48}/g, (m) => m.slice(0, 4) + '…' + m.slice(-4));
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    if (env.SENTRY_DSN) {
      Sentry.init({
        dsn: env.SENTRY_DSN,
        environment: env.ENV || 'dev',
        tracesSampleRate: 0.1,
        beforeSend(event) {
          if (event.request?.url) event.request.url = maskPII(String(event.request.url));
          if (event.message) event.message = maskPII(event.message);
          if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map((b) => ({
            ...b,
            message: b.message ? maskPII(b.message) : b.message,
          }));
          return event;
        },
      });
      const handler = Sentry.wrap((req: Request, env2: Env, ctx2: ExecutionContext) => app.fetch(req, env2, ctx2));
      return handler(request, env, ctx);
    }
    // Basic env validation
    for (const k of ['DYNAMIC_JWKS_URL','SOLANA_RPC','USDC_MINT']) {
      if (!(env as any)[k]) {
        return new Response(JSON.stringify({ error: 'server_misconfig', missing: k }), { status: 500, headers: { 'content-type': 'application/json' } });
      }
    }
    return app.fetch(request, env, ctx);
  },
};

// Durable Objects (extend later)
export class BetRoom {
  state: DurableObjectState;
  env: Env;
  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }
  sockets = new Set<WebSocket>();
  async fetch(req: Request) {
    const url = new URL(req.url);
    if (req.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      server.accept();
      server.addEventListener('close', () => { this.sockets.delete(server); });
      server.addEventListener('error', () => { this.sockets.delete(server); });
      this.sockets.add(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname.endsWith('/broadcast') && req.method === 'POST') {
      const data = await req.json().catch(() => ({}));
      const payload = JSON.stringify(data);
      for (const ws of this.sockets) {
        try { ws.send(payload); } catch {}
      }
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('OK');
  }
}
export class ExecutorQueue {
  state: DurableObjectState;
  env: Env;
  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }
  async fetch(_req: Request) {
    return new Response('OK');
  }
}
