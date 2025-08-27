import * as Sentry from '@sentry/react-native';

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (!DSN) return; // optional in dev
  Sentry.init({
    dsn: DSN,
    enableAutoSessionTracking: true,
    tracesSampleRate: 0.1,
    beforeSend(event) {
      // Mask base58-like long substrings (wallets)
      function mask(v: unknown): unknown {
        if (typeof v === 'string') {
          return v.replace(/[1-9A-HJ-NP-Za-km-z]{32,48}/g, (m) => m.slice(0, 4) + '…' + m.slice(-4));
        }
        return v;
      }
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map((b) => ({ ...b, message: mask(b.message) as string }));
      }
      if (event.message) event.message = mask(event.message) as string;
      if (event.request && event.request.url) event.request.url = mask(event.request.url) as string;
      return event;
    },
  });
}

export const SentryBoundary = Sentry.ErrorBoundary;
