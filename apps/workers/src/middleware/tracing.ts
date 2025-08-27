import { createMiddleware } from 'hono/factory';
import * as Sentry from '@sentry/cloudflare';

export const tracing = createMiddleware(async (c, next) => {
  const url = new URL(c.req.url);
  const name = `${c.req.method} ${url.pathname}`;
  return await Sentry.startSpan({ name, op: 'http.server' }, async () => {
    await next();
  });
});
