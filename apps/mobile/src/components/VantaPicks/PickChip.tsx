import React from "react";
import { TouchableOpacity, Text, StyleSheet, View } from "react-native";

// Props for PickChip component
export type PickChipProps = {
  label: string;
  selected: boolean;
  onSelect: () => void;
  result?: "won" | "lost" | "pending";
};

/**
 * PickChip displays a selectable chip for a pick, with color feedback for selection and result.
 * Handles accessibility and user feedback for tap events.
 */
export const PickChip: React.FC<PickChipProps> = ({ label, selected, onSelect, result }) => {
  // Determine chip color based on selection and result
  let backgroundColor = selected ? "#2563eb" : "#f3f4f6";
  if (result === "won") backgroundColor = "#22c55e";
  if (result === "lost") backgroundColor = "#ef4444";

  // Accessibility label for screen readers
  const accessibilityLabel = `${label}${selected ? ' selected' : ''}${result ? ` (${result})` : ''}`;

  return (
    <TouchableOpacity
      style={[styles.chip, { backgroundColor }]}
      onPress={onSelect}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      activeOpacity={0.7}
    >
      <Text style={[styles.text, selected && { color: "#fff" }]}>{label}</Text>
      {/* Show result status for won/lost */}
      {result && result !== "pending" && (
        <View style={{ marginLeft: 6 }}>
          <Text style={{ fontSize: 12, color: selected ? "#fff" : backgroundColor === "#22c55e" ? "#fff" : "#ef4444" }}>
            {result === "won" ? "✔" : "✖"}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// Styles for PickChip
const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    margin: 4,
    minWidth: 60,
  },
  text: {
    fontSize: 16,
    color: "#2563eb",
    fontWeight: "bold",
  },
});
