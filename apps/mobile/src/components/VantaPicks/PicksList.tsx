import React, { useState } from "react";
import { View, Text, FlatList, ActivityIndicator } from "react-native";
import { PickChip } from "./PickChip";
import { useQuery } from '@tanstack/react-query';
import { fetchActivePicks } from "../../api/picks";

// VantaPick type for picks returned from backend
export interface VantaPick {
  id: string;
  label: string;
  result?: "won" | "lost" | "pending";
}

// Props for PicksList component
interface PicksListProps {
  maxSelectable?: number;
  onSelectionChange?: (selected: string[]) => void;
}

/**
 * PicksList displays a list of VantaPicks and allows selection up to maxSelectable.
 * Handles loading, error, and empty states. Notifies parent on selection change.
 */
export const PicksList: React.FC<PicksListProps> = ({ maxSelectable = 3, onSelectionChange }) => {
  // Track selected pick IDs
  const [selected, setSelected] = useState<string[]>([]);

  // Fetch picks from backend
  const { data, isLoading, isError, refetch } = useQuery<VantaPick[]>({
    queryKey: ['vanta-picks'],
    queryFn: async () => {
      const res = await fetchActivePicks();
      // Defensive: ensure picks is an array
      return Array.isArray(res.picks) ? res.picks : [];
    },
    staleTime: 60_000, // cache for 1 min
  });

  // Handle selection logic with edge-case checks
  const handleSelect = (id: string) => {
    let next: string[];
    if (selected.includes(id)) {
      next = selected.filter((x) => x !== id);
    } else if (selected.length < maxSelectable) {
      next = [...selected, id];
    } else {
      // User tried to select more than allowed
      next = selected;
    }
    setSelected(next);
    onSelectionChange?.(next);
  };

  // Loading state with spinner
  if (isLoading) {
    return (
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <ActivityIndicator size="large" color="#888" />
        <Text>Loading picks...</Text>
      </View>
    );
  }

  // Error state with retry
  if (isError) {
    return (
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <Text style={{ color: 'red', marginBottom: 8 }}>Error loading picks.</Text>
        <Text onPress={() => refetch()} style={{ color: 'blue', textDecorationLine: 'underline' }}>Tap to retry</Text>
      </View>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <Text>No picks available.</Text>
      </View>
    );
  }

  // Main UI
  return (
    <View>
      <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 8 }}>
        Select up to {maxSelectable} picks:
      </Text>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PickChip
            label={item.label}
            selected={selected.includes(item.id)}
            onSelect={() => handleSelect(item.id)}
            result={item.result}
          />
        )}
        horizontal
        showsHorizontalScrollIndicator={false}
      />
      {/* User feedback if maxSelectable reached */}
      {selected.length >= maxSelectable && (
        <Text style={{ color: 'orange', marginTop: 8 }}>
          Maximum picks selected.
        </Text>
      )}
    </View>
  );
};
