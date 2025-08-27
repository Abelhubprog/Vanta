
// apps/mobile/src/api/client.ts
import { getJWT } from '../auth/jwt';

function getApiBase(): string {
  const v = process.env.EXPO_PUBLIC_API_BASE;
  if (!v) throw new Error('Missing EXPO_PUBLIC_API_BASE');
  return v.replace(/\/$/, '');
}

export type ApiOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
};

export async function apiClient(path: string, opts: ApiOptions = {}) {
  const base = getApiBase();
  const token = await getJWT();
  const method = opts.method || 'GET';
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {}),
  };
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(json?.message || json?.error || 'request_failed');
  return json;
}

// Convenience helpers for flows that return base64 transactions
export async function apiTx(path: string, body: unknown): Promise<string> {
  const json = await apiClient(path, { method: 'POST', body });
  const txBase64 = json?.txBase64 as string | undefined;
  if (!txBase64) throw new Error('Server did not return txBase64');
  return txBase64;
}
