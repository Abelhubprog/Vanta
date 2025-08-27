import { View, Text, Alert } from "react-native";
import { getPublicKeyBase58 } from "../../src/wallet";
import { useEffect, useState } from "react";
import { createDynamicClient } from "../../src/auth/dynamic.client";
import { Header } from "../../src/components/Header";
import { Card, Button } from "@ui";
import React, { useMemo } from 'react';

export default function Profile() {
  const [pub, setPub] = useState<string>("");
  const dynamicSdk = useMemo(() => { try { return require('@dynamic-labs/react-native'); } catch { return null; } }, []);
  const ctx = dynamicSdk?.useDynamicContext ? dynamicSdk.useDynamicContext() : null;
  useEffect(() => {
    getPublicKeyBase58().then(setPub).catch(() => setPub(""));
  }, []);
  async function logout() {
    await createDynamicClient().logout();
    Alert.alert("Logged out");
  }
  return (
    <View className="flex-1 bg-background">
      <Header title="Profile" />
      <View className="p-4 gap-4">
        <Card title="Wallet">
          <Text className="text-text/80">{pub ? `${pub.slice(0, 6)}…${pub.slice(-4)}` : "—"}</Text>
        </Card>
        {ctx ? (
          <Card title="Dynamic Profile">
            <Text className="text-text/80">Authenticated: {String((ctx as any)?.isAuthenticated ?? !!(ctx as any)?.user)}</Text>
            {(ctx as any)?.user?.email ? <Text className="text-text/80">Email: {(ctx as any).user.email}</Text> : null}
          </Card>
        ) : null}
        <Button title="Logout" variant="destructive" onPress={logout} className="self-start" />
      </View>
    </View>
  );
}
