import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";

export interface Pick {
  label: string;
  odds: number;
  match: string;
  time: string;
}

export interface ReceiptFrameProps {
  wallet: string;
  picks: Pick[];
  betAmount: number;
  totalOdds: number;
  startTime: string;
  endTime: string;
}

export const ReceiptFrame: React.FC<ReceiptFrameProps> = ({ wallet, picks, betAmount, totalOdds, startTime, endTime }: ReceiptFrameProps) => {
  return (
    <View style={styles.frame}>
      <View style={styles.header}>
        <Text style={styles.wallet}>Wallet: {wallet}</Text>
        <Image source={require("../../../assets/images/betvanta-logo.png")}
          style={styles.logo} resizeMode="contain" />
      </View>
      <Text style={styles.title}>Your BetVanta Receipt</Text>
      <View style={styles.picksSection}>
        {picks.map((pick: Pick, idx: number) => (
          <View key={idx} style={styles.pickRow}>
            <Text style={styles.pickLabel}>{pick.label}</Text>
            <Text style={styles.pickMatch}>{pick.match} ({pick.time})</Text>
            <Text style={styles.pickOdds}>Odds: {pick.odds}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.amount}>Bet Amount: ${betAmount.toFixed(2)}</Text>
      <Text style={styles.odds}>Total Odds: {totalOdds}</Text>
      <Text style={styles.times}>Start: {startTime} | End: {endTime}</Text>
      <Text style={styles.slogan}>BetVanta: Where AI meets DeFi betting!</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    margin: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  wallet: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#2563eb",
  },
  logo: {
    width: 48,
    height: 48,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
    color: "#2563eb",
  },
  picksSection: {
    marginBottom: 12,
  },
  pickRow: {
    marginBottom: 8,
  },
  pickLabel: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#22c55e",
  },
  pickMatch: {
    fontSize: 14,
    color: "#334155",
  },
  pickOdds: {
    fontSize: 14,
    color: "#ef4444",
  },
  amount: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
    color: "#2563eb",
  },
  odds: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#22c55e",
  },
  times: {
    fontSize: 14,
    color: "#334155",
    marginBottom: 8,
  },
  slogan: {
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    color: "#f59e42",
    marginTop: 16,
  },
});
