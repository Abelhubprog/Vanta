import { createMiddleware } from 'hono/factory';

export const errorHandler = createMiddleware(async (c, next) => {
  const rid = crypto.randomUUID();
  try {
    await next();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Basic logging; can be replaced with Sentry
    console.error(`[${rid}]`, msg);
    return c.json({ error: 'internal_error', requestId: rid }, 500);
  }
});
