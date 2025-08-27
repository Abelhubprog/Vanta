import "react-native-get-random-values";
import "react-native-url-polyfill/auto";
import { Buffer } from "buffer";
// @ts-ignore
if (!(global as any).Buffer) (global as any).Buffer = Buffer;

import { Stack, useRouter } from "expo-router";
import { QueryClient, QueryClientProvider, onlineManager, focusManager } from "@tanstack/react-query";
import { AppState, Platform, Alert } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";
import { getJWT } from "../src/auth/jwt";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NetworkBanner } from "../src/components/NetworkBanner";
import { useNetInfo } from "@react-native-community/netinfo";
import { initSentry } from "../src/telemetry/sentry";
import { DynamicProvider } from "../src/auth/DynamicProvider";
import { SentryBoundary } from "../src/telemetry/sentry";

onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

function onAppStateChange(status: string) {
  if (Platform.OS !== "web") {
    focusManager.setFocused(status === "active");
  }
}

const client = new QueryClient();

function assertEnvOnce() {
  const base = process.env.EXPO_PUBLIC_API_BASE;
  const dyn = process.env.EXPO_PUBLIC_DYNAMIC_ENV_ID;
  if (!base || !dyn) {
    const missing = [!base ? 'EXPO_PUBLIC_API_BASE' : null, !dyn ? 'EXPO_PUBLIC_DYNAMIC_ENV_ID' : null].filter(Boolean).join(', ');
    Alert.alert('Configuration Required', `Missing env: ${missing}. Update apps/mobile/.env.example, set values, and rebuild the Dev Client.`);
  }
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const net = useNetInfo();
  const router = useRouter();
  useEffect(() => {
    const sub = AppState.addEventListener("change", onAppStateChange);
    initSentry();
    assertEnvOnce();
    (async () => {
      const jwt = await getJWT();
      if (!jwt) {
        router.replace("/login");
      }
      setReady(true);
    })();
    return () => sub.remove();
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <DynamicProvider>
        <QueryClientProvider client={client}>
          <SentryBoundary fallback={<></>}>
            <StatusBar style="light" />
            <NetworkBanner />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="login" />
            </Stack>
          </SentryBoundary>
        </QueryClientProvider>
      </DynamicProvider>
    </SafeAreaProvider>
  );
}
import "react-native-gesture-handler";
