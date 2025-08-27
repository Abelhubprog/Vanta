import { useQuery } from '@tanstack/react-query';
import { View, Text, FlatList, RefreshControl, Pressable } from 'react-native';
import { Header } from '../../src/components/Header';
import { Card, Badge } from '@ui';
import { apiClient } from '../../src/api/client';
import { useRouter } from 'expo-router';

type Row = { bet_pda: string; bettor: string; amount: number; total_odds: number; status: string; created_at: string };

export default function MyBets() {
  const router = useRouter();
  const q = useQuery({
    queryKey: ['my-bets'],
    queryFn: async () => {
      const json = await apiClient('/bets', { method: 'GET' });
      return (json.rows || []) as Row[];
    },
  });
  return (
    <View className="flex-1 bg-background">
      <Header title="My Bets" subtitle="Recent bet requests" />
      <FlatList
        className="px-4"
        data={q.data || []}
        contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
        keyExtractor={(r) => r.bet_pda}
        refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={() => q.refetch()} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: '/(tabs)/my-bets/[betPda]', params: { betPda: item.bet_pda } })}>
            <Card>
              <View className="flex-row justify-between items-center">
                <Text className="text-text font-semibold">{item.bet_pda.slice(0, 6)}…{item.bet_pda.slice(-6)}</Text>
                <Badge label={String(item.status)} variant={item.status === 'resolved' ? 'success' : item.status === 'accepted' ? 'default' : 'warning'} />
              </View>
              <Text className="text-text/70">Amount: ${(Number(item.amount)).toFixed(2)} • Odds: {Number(item.total_odds).toFixed(2)}</Text>
              <Text className="text-text/60 text-xs">{new Date(item.created_at).toLocaleString()}</Text>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}
