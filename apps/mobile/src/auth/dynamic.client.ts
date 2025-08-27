import { Alert } from "react-native";
import Constants from "expo-constants";
import { getJWT, setJWT, clearJWT } from "./jwt";

type DynamicClient = {
  isReady: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => Promise<string | null>;
};

function requireEnv(name: string): string {
  const v = (Constants.expoConfig?.extra as any)?.[name] ?? process.env[name] ?? (global as any)[name];
  const env = (process.env as any)[name] ?? v;
  if (!env || String(env).length === 0) {
    throw new Error(`${name} is required. Set it in .env and rebuild.`);
  }
  return String(env);
}

export function createDynamicClient(): DynamicClient {
  // Validate required envs early
  const dynamicEnvId = process.env.EXPO_PUBLIC_DYNAMIC_ENV_ID;
  const apiBase = process.env.EXPO_PUBLIC_API_BASE;
  if (!dynamicEnvId || !apiBase) {
    const missing = [
      !dynamicEnvId ? "EXPO_PUBLIC_DYNAMIC_ENV_ID" : null,
      !apiBase ? "EXPO_PUBLIC_API_BASE" : null
    ].filter(Boolean);
    Alert.alert(
      "Configuration Error",
      `Missing env: ${missing.join(", ")}. Update apps/mobile/.env and rebuild.`,
    );
    throw new Error(`Missing required env: ${missing.join(", ")}`);
  }

  // Prefer Dynamic SDK token if available; fallback to dev token when not.
  return {
    isReady: true,
    async login() {
      const base = requireEnv("EXPO_PUBLIC_API_BASE");
      const verifyUrl = `${base.replace(/\/$/, "")}/auth/verify`;
      try {
        let token: string | null = null;
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const dynamic = require('@dynamic-labs/react-native');
          const ctx = dynamic?.useDynamicContext ? dynamic.useDynamicContext() : null;
          if (ctx) {
            const maybeToken = (ctx as any)?.authToken || (ctx as any)?.user?.token;
            if (typeof maybeToken === 'string' && maybeToken.length > 0) token = maybeToken;
            if (!token && typeof (ctx as any)?.getAuthToken === 'function') {
              const t = await (ctx as any).getAuthToken();
              if (typeof t === 'string') token = t;
            }
            if (!token && (ctx as any)?.sdkClient && typeof (ctx as any).sdkClient.getAuthToken === 'function') {
              const t = await (ctx as any).sdkClient.getAuthToken();
              if (typeof t === 'string') token = t;
            }
          }
        } catch {}
        if (!token) token = 'test';

        const res = await fetch(verifyUrl, { method: "GET", headers: { authorization: `Bearer ${token}` } });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`Auth verify failed: ${res.status} ${txt}`);
        }
        await setJWT(token);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        Alert.alert("Login failed", msg);
        throw new Error(msg);
      }
    },
    async logout() {
      await clearJWT();
    },
    async getToken() {
      return await getJWT();
    }
  };
}
