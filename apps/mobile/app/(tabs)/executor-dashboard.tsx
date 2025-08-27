import { View, Text, Alert } from "react-native";
import { Header } from "../../src/components/Header";
import { Card, Button, Input } from "@ui";
import { useState } from "react";
import { useBettingStore } from "../../src/state/useBettingStore";
import { acceptBet, resolveBet, executorRegister, executorDeposit, executorWithdraw } from "../../src/api/bets";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../src/api/client";
import { getPublicKeyBase58 } from "../../src/wallet";

export default function ExecutorDashboard() {
  const last = useBettingStore((s) => s.lastBetPda);
  const [betPda, setBetPda] = useState<string>(last || "");
  const [bettor, setBettor] = useState<string>("");
  const [win, setWin] = useState<boolean>(true);
  const [owner, setOwner] = useState<string>("");
  useEffect(() => { getPublicKeyBase58().then(setOwner).catch(() => setOwner("")); }, []);
  const stakeQ = useQuery({
    queryKey: ['stake', owner],
    enabled: !!owner,
    queryFn: async () => {
      const json = await apiClient(`/executor/stake/${owner}`, { method: 'GET' });
      return json as { amount: string };
    }
  });

  async function onAccept() {
    try {
      if (!betPda) throw new Error('Enter bet PDA');
      const sig = await acceptBet(betPda);
      Alert.alert('Accepted', sig);
    } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Accept failed', msg); }
  }

  async function onResolve() {
    try {
      const bp = betPda || last || '';
      if (!bp) throw new Error('Enter bet PDA');
      const sig = await resolveBet(bp, bettor || undefined, win);
      Alert.alert('Resolved', sig);
    } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Resolve failed', msg); }
  }
  async function onRegister() { try { const sig = await executorRegister(); Alert.alert('Registered', sig); } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Register failed', msg); } }
  const [dep, setDep] = useState<string>('1');
  const [wd, setWd] = useState<string>('1');
  async function onDeposit() { try { const sig = await executorDeposit(Math.floor(Number(dep||'1')*1_000_000)); Alert.alert('Deposited', sig);} catch(e: unknown){ const msg = e instanceof Error ? e.message : String(e); Alert.alert('Deposit failed', msg);} }
  async function onWithdraw() { try { const sig = await executorWithdraw(Math.floor(Number(wd||'1')*1_000_000)); Alert.alert('Withdrew', sig);} catch(e: unknown){ const msg = e instanceof Error ? e.message : String(e); Alert.alert('Withdraw failed', msg);} }
  return (
    <View className="flex-1 bg-background">
      <Header title="Executor" subtitle="Stake & live queue" />
      <View className="p-4 gap-4">
        <Card title="Capacity" description="Collateral & thresholds">
          <Text className="text-text/60">Stake USDC: {stakeQ.data ? (Number(stakeQ.data.amount)/1_000_000).toFixed(2) : '—'}</Text>
        </Card>
        <Card title="Actions">
          <Input label="Bet PDA" placeholder="Bet PDA" value={betPda} onChangeText={setBetPda} />
          <View className="h-2" />
          <Button title="Accept Bet" onPress={onAccept} />
        </Card>
        <Card title="Staking" description="USDC collateral">
          <Button title="Register Executor" onPress={onRegister} />
          <View className="h-2" />
          <Input label="Deposit (USDC)" value={dep} onChangeText={setDep} keyboardType="decimal-pad" />
          <View className="h-2" />
          <Button title="Deposit" onPress={onDeposit} />
          <View className="h-2" />
          <Input label="Withdraw (USDC)" value={wd} onChangeText={setWd} keyboardType="decimal-pad" />
          <View className="h-2" />
          <Button title="Withdraw" onPress={onWithdraw} />
        </Card>
        <Card title="Resolve">
          <Input label="Bettor (base58)" placeholder="Bettor pubkey (optional)" value={bettor} onChangeText={setBettor} />
          <View className="flex-row gap-3 mt-3">
            <Button title={win ? 'Outcome: Win' : 'Outcome: Loss'} variant="secondary" onPress={() => setWin(!win)} className="flex-1" />
            <Button title="Resolve" onPress={onResolve} className="flex-1" />
          </View>
        </Card>
      </View>
    </View>
  );
}
