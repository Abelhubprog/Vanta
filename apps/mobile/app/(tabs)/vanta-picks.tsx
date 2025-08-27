import { useQuery } from "@tanstack/react-query";
import { View, Text, FlatList, RefreshControl } from "react-native";
import { apiClient } from "../../src/api/client";
import { Header } from "../../src/components/Header";
import { Card, Button, Badge } from "@ui";
import { useRouter } from "expo-router";
import { useBettingStore } from "../../src/state/useBettingStore";

type Pick = {
  id: string;
  sport_type: string;
  market_type: string;
  odds: number;
  match_time: string;
  team: string;
};

export default function VantaPicks() {
  const router = useRouter();
  const selected = useBettingStore((s) => s.selectedPicks);
  const setSelected = useBettingStore((s) => s.setSelectedPicks);
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["vanta-picks"],
    queryFn: async (): Promise<Pick[]> => {
      const res = await apiClient("/vanta-picks/active");
      return res.items as Pick[];
    }
  });

  return (
    <View className="flex-1 bg-background">
      <Header title="VantaPicks" subtitle="Curated daily picks" />
      <FlatList
        className="px-4"
        contentContainerStyle={{ paddingVertical: 12, gap: 12, paddingBottom: 80 }}
        data={data ?? []}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
        renderItem={({ item }) => {
          const isSelected = selected.includes(item.id);
          const canAddMore = selected.length < 3 || isSelected;
          return (
          <Card>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-text font-semibold">{item.team}</Text>
              <Badge label={item.sport_type} />
            </View>
            <Text className="text-text/70 mb-1">{item.market_type} • Odds {item.odds}</Text>
            <Text className="text-text/60 text-xs">{new Date(item.match_time).toLocaleString()}</Text>
            <View className="mt-3 flex-row gap-3">
              <Button
                title={isSelected ? "Remove" : "Add"}
                variant={isSelected ? "outline" : "secondary"}
                className="flex-1"
                disabled={!isSelected && !canAddMore}
                onPress={() => {
                  if (isSelected) setSelected(selected.filter((id) => id !== item.id));
                  else if (canAddMore) setSelected([...selected, item.id]);
                }}
              />
              <Button title="Details" variant="outline" className="flex-1" />
            </View>
          </Card>
          );
        }}
        ListFooterComponent={selected.length > 0 ? (
          <View className="mt-2 mb-8">
            <Button title={`Continue (${selected.length}/3)`} onPress={() => router.push('/(tabs)/place-bet')} />
          </View>
        ) : null}
      />
    </View>
  );
}
