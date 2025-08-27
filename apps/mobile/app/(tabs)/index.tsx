import { View, Text, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { getPublicKeyBase58 } from "../../src/wallet";
import { Header } from "../../src/components/Header";
import { Card, Button, Input } from "@ui";
import { useBettingStore } from "../../src/state/useBettingStore";
import { apiClient } from "../../src/api/client";

export default function Dashboard() {
  const router = useRouter();
  const last = useBettingStore((s) => s.lastBetPda);
  const [betPda, setBetPda] = useState<string>(last || "");
  const [status, setStatus] = useState<any>(null);
  const [pub, setPub] = useState<string>("");
  useEffect(() => {
    getPublicKeyBase58().then(setPub).catch(() => setPub(""));
  }, []);
  return (
    <View className="flex-1 bg-background">
      <Header title="Dashboard" subtitle="Overview and quick actions" />
      <View className="p-4 gap-4">
        <Card title="Wallet" description="Connected public key">
          <Text className="text-text/80">{pub ? `${pub.slice(0, 6)}…${pub.slice(-4)}` : "—"}</Text>
        </Card>
        <Card title="Quick Actions">
          <View className="flex-row gap-3">
            <Button title="Place Bet" className="flex-1" onPress={() => router.push('/(tabs)/place-bet')} />
            <Button title="Picks" variant="secondary" className="flex-1" onPress={() => router.push('/(tabs)/vanta-picks')} />
            <Button title="My Bets" variant="secondary" className="flex-1" onPress={() => router.push('/(tabs)/my-bets')} />
          </View>
        </Card>
        <Card title="Last Bet Status" description="Live account read">
          <Input placeholder="Bet PDA" value={betPda} onChangeText={setBetPda} />
          <View className="h-2" />
          <Button title="Refresh" onPress={async () => {
            try {
              if (!betPda) throw new Error('Enter a Bet PDA');
              const json = await apiClient(`/bets/${betPda}/live`, { method: 'GET' });
              setStatus(json);
            } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Error', msg); }
          }} />
          {status ? (
            <View className="mt-2">
              <Text className="text-text/80">State: {String(status.stateName || status.state)}</Text>
              <Text className="text-text/80">Stake USDC: {(Number(status.stakeUsdc)/1_000_000).toFixed(2)}</Text>
              <Text className="text-text/80">Escrow USDC: {status.escrowAmount ? (Number(status.escrowAmount)/1_000_000).toFixed(2) : '—'}</Text>
              <Text className="text-text/60 text-xs">Bettor: {status.bettor?.slice(0,6)}…{status.bettor?.slice(-4)}</Text>
            </View>
          ) : null}
        </Card>
      </View>
    </View>
  );
}
