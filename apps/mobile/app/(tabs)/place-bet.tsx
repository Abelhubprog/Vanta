import { useMutation } from "@tanstack/react-query";
import { View, Text, Alert, Modal, Share, Linking } from "react-native";
import { apiClient } from "../../src/api/client";
import { signAndSend } from "../../src/chain/solana";
import { Header } from "../../src/components/Header";
import { Card, Button, Input } from "@ui";
import { useEffect, useState } from "react";
import { useBettingStore } from "../../src/state/useBettingStore";
import { ReceiptFrame } from "../../src/components/Frame/ReceiptFrame";
import { getPublicKeyBase58 } from "../../src/wallet";
import { generateFrame } from "../../src/api/frames";

export default function PlaceBet() {
  const [amount, setAmount] = useState<string>("1");
  const setLastBetPda = useBettingStore((s) => s.setLastBetPda);
  const selected = useBettingStore((s) => s.selectedPicks);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSig, setLastSig] = useState<string>("");
  const [walletB58, setWalletB58] = useState<string>("");
  useEffect(() => { getPublicKeyBase58().then(setWalletB58).catch(() => setWalletB58("")); }, []);
  const m = useMutation<{ sig: string; betPda?: string }>({
    mutationFn: async () => {
      // Build a minimal payload compatible with Workers zod schema
      const stakeUsdc = Math.max(1, Math.floor(Number(amount || '1') * 1_000_000)); // 6 decimals
      const payload = {
        betId: Math.floor(Date.now() / 1000),
        stakeUsdc,
        totalOddsBps: 12000,
        legs: selected.map((id) => ({ pick: id, oddsBps: 12000, kickoffTs: Math.floor(Date.now()/1000) + 3600 })),
        expiresTs: Math.floor(Date.now() / 1000) + 1800,
      };
      const { txBase64, betPda } = await apiClient('/bets/create', { method: 'POST', body: payload });
      const sig = await signAndSend(txBase64);
      if (betPda) setLastBetPda(betPda);
      setLastSig(sig);
      setShowReceipt(true);
      // Generate a server-side frame in R2 (best-effort)
      try { if (betPda) await generateFrame({ betPda, stakeUsdc, totalOddsBps: 12000, ts: Math.floor(Date.now()/1000) }); } catch {}
      return { sig, betPda };
    },
    onSuccess: (res) => Alert.alert("Bet placed", `Sig: ${res.sig}\nBet PDA: ${res.betPda ?? 'unknown'}`),
  });

  return (
    <View className="flex-1 bg-background">
      <Header title="Place Bet" subtitle="Max 3 picks per bet" />
      <View className="p-4 gap-4">
        <Card title="Basket" description="Selected picks (max 3)">
          {selected.length === 0 ? (
            <Text className="text-text/60">No picks yet. Choose from VantaPicks.</Text>
          ) : (
            <View className="gap-2">
              {selected.map((id) => (
                <Text key={id} className="text-text/80">• {id.slice(0,6)}…{id.slice(-4)}</Text>
              ))}
              <Text className="text-text/60 text-xs">{selected.length}/3 selected</Text>
            </View>
          )}
        </Card>
        <Card title="Amount">
          <Input placeholder="Amount in USDC" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        </Card>
        <Button title={m.isPending ? "Placing…" : "Place Bet"} onPress={() => m.mutate()} disabled={selected.length === 0} />
      </View>
    </View>
    <Modal visible={showReceipt} animationType="slide" onRequestClose={() => setShowReceipt(false)}>
      <View className="flex-1 bg-background items-center justify-center">
        <ReceiptFrame
          wallet={walletB58 ? `${walletB58.slice(0,6)}…${walletB58.slice(-4)}` : '—'}
          picks={selected.map((id) => ({ label: id.slice(0,6)+"…"+id.slice(-4), odds: 1.2, match: id, time: new Date().toLocaleString() }))}
          betAmount={Number(amount || '1')}
          totalOdds={1.2 * Math.max(1, selected.length)}
          startTime={new Date().toLocaleString()}
          endTime={new Date(Date.now() + 2*3600*1000).toLocaleString()}
        />
        <View className="px-4 w-full gap-2">
          <Button title="Share Receipt" onPress={() => {
            const lines = [
              `BetVanta Receipt`,
              `Wallet: ${walletB58 ? walletB58.slice(0,6)+'…'+walletB58.slice(-4) : '—'}`,
              `Picks: ${selected.map(id => id.slice(0,6)+'…'+id.slice(-4)).join(', ')}`,
              `Amount: ${amount}`,
              `Sig: ${lastSig}`,
            ];
            Share.share({ message: lines.join('\n') }).catch(() => {});
          }} />
          <Button title="View on Explorer" onPress={() => {
            const cluster = (process.env.EXPO_PUBLIC_CLUSTER || 'devnet').toLowerCase();
            const url = cluster === 'mainnet'
              ? `https://solscan.io/tx/${lastSig}`
              : `https://solscan.io/tx/${lastSig}?cluster=devnet`;
            Linking.openURL(url).catch(() => {});
          }} />
          <Button title="Close" onPress={() => setShowReceipt(false)} />
        </View>
      </View>
    </Modal>
  );
}
