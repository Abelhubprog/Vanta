import { View, Text, Alert } from "react-native";
import { useRouter } from "expo-router";
import { createDynamicClient } from "../src/auth/dynamic.client";
import { getPublicKeyBase58 } from "../src/wallet";
import { Button } from "@ui";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useEffect, useMemo } from 'react';

export default function Login() {
  const router = useRouter();
  // Dynamically detect Dynamic RN SDK
  const dynamicSdk = useMemo(() => {
    try { return require('@dynamic-labs/react-native'); } catch { return null; }
  }, []);
  const ctx = dynamicSdk?.useDynamicContext ? dynamicSdk.useDynamicContext() : null;

  async function onConnect() {
    try {
      const dyn = createDynamicClient();
      await dyn.login();
      const pub = await getPublicKeyBase58();
      Alert.alert("Connected", `Wallet: ${pub.slice(0, 4)}…${pub.slice(-4)}`);
      router.replace("/(tabs)");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert("Login error", msg);
    }
  }

  // If Dynamic SDK is present, attempt auto-continue after SDK-auth
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // If Dynamic context indicates authenticated, continue to acquire app JWT
        const isAuthed = !!(ctx as any)?.isAuthenticated || !!(ctx as any)?.user;
        if (isAuthed && !cancelled) {
          await onConnect();
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [ctx]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-text text-3xl font-bold mb-2">BetVanta</Text>
        <Text className="text-text/70 mb-10 text-center">Mobile-first Solana betting with secure embedded wallet</Text>
        {dynamicSdk ? (
          <>
            <Button
              title="Sign in with Dynamic"
              className="w-full mb-2"
              onPress={() => {
                try {
                  const showAuth = (ctx as any)?.setShowAuthFlow || (ctx as any)?.showAuthFlow;
                  if (typeof showAuth === 'function') showAuth(true);
                  else onConnect();
                } catch { onConnect(); }
              }}
            />
            {dynamicSdk.DynamicAuthFlow ? React.createElement(dynamicSdk.DynamicAuthFlow) : null}
            <Text className="text-text/60 text-xs mt-2">Dynamic SDK detected</Text>
            <Button title="Continue" variant="secondary" className="w-full mt-4" onPress={onConnect} />
          </>
        ) : (
          <Button title="Connect Embedded Wallet" onPress={onConnect} className="w-full" />
        )}
        <Text className="text-text/60 text-xs mt-3">Powered by Dynamic.xyz</Text>
      </View>
    </SafeAreaView>
  );
}
