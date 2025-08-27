import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { View, Text, RefreshControl, ScrollView } from 'react-native';
import { Header } from '../../../src/components/Header';
import { apiClient } from '../../../src/api/client';
import { Card, Button } from '@ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';

export default function BetDetail() {
  const { betPda } = useLocalSearchParams<{ betPda: string }>();
  const q = useQuery({
    queryKey: ['bet-live', betPda],
    queryFn: async () => apiClient(`/bets/${betPda}/live`, { method: 'GET' }),
    enabled: !!betPda,
  });
  const v = q.data || {};
  useEffect(() => {
    if (!betPda) return;
    const base = process.env.EXPO_PUBLIC_API_BASE as string;
    const url = `${base.replace(/\/$/, '')}/ws/bets/${betPda}`;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(url);
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data));
          if (data?.type === 'bet_status' && data?.betPda === betPda) q.refetch();
        } catch {}
      };
    } catch {}
    return () => { try { ws?.close(); } catch {} };
  }, [betPda]);
  return (
    <View className="flex-1 bg-background">
      <Header title="Bet Detail" subtitle={String(betPda)} />
      <ScrollView className="px-4" refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={() => q.refetch()} />}
        contentContainerStyle={{ paddingVertical: 12, gap: 12 }}>
        <Card title="Status">
          <Text className="text-text/80">State: {String(v.stateName || v.state)}</Text>
          <Text className="text-text/80">Stake USDC: {v.stakeUsdc ? (Number(v.stakeUsdc)/1_000_000).toFixed(2) : '—'}</Text>
          <Text className="text-text/80">Escrow USDC: {v.escrowAmount ? (Number(v.escrowAmount)/1_000_000).toFixed(2) : '—'}</Text>
          <Text className="text-text/60 text-xs">Bettor: {v.bettor ? v.bettor.slice(0,6)+'…'+v.bettor.slice(-4) : '—'}</Text>
        </Card>
        <Card title="Legs">
          {Array.isArray(v.legs) && v.legs.length > 0 ? v.legs.map((l: any) => (
            <Text key={l.pick} className="text-text/80">• {l.pick.slice(0,6)}…{l.pick.slice(-4)} ({l.oddsBps} bps)</Text>
          )) : <Text className="text-text/60">No legs available</Text>}
        </Card>
      </ScrollView>
    </View>
  );
}
