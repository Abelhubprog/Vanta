import { View, Text, Alert } from "react-native";
import { Header } from "../../src/components/Header";
import { Card, Button, Input } from "@ui";
import { useEffect, useState } from "react";
import { postPick } from "../../src/api/picks";
import { platformConfig, platformInit, getFlags, setFlag, getConfig } from "../../src/api/admin";
import { wallet } from "../../src/wallet";

export default function Admin() {
  const [odds, setOdds] = useState<string>("19500");
  const [kickoff, setKickoff] = useState<string>(String(Math.floor(Date.now()/1000)+3600));
  const [marketHash, setMarketHash] = useState<string>("0x" + "ab".repeat(32));
  const [nonce, setNonce] = useState<string>(String(Math.floor(Date.now()/1000)));

  async function onPostPick() {
    try {
      const sig = await postPick(Number(odds), Number(kickoff), marketHash, Number(nonce));
      Alert.alert('Pick posted', sig);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert('Error', msg);
    }
  }
  const [config, setConfig] = useState<any>(null);
  const [net, setNet] = useState<any>(null);
  const [fee, setFee] = useState<string>('250');
  const [usdc, setUsdc] = useState<string>('');
  const [flags, setFlags] = useState<any[]>([]);
  useEffect(() => {
    platformConfig().then(setConfig).catch(() => setConfig(null));
    getConfig().then(setNet).catch(() => setNet(null));
    getFlags().then((r) => setFlags(r.rows || [])).catch(() => setFlags([]));
  }, []);
  async function onSaveFlags() {
    try {
      await setFlag('access_min_stake_usdc', 100_000_000); // $100 USDC
      await setFlag('ALLOW_PICKS_PUBLIC', false);
      Alert.alert('Flags saved');
    } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Save failed', msg); }
  }
  async function onInitPlatform() {
    try {
      const { txBase64, platform } = await platformInit(Number(fee), usdc || undefined);
      const sig = await wallet.signAndSendTx(txBase64);
      Alert.alert('Platform initialized', `${sig}\n${platform}`);
      platformConfig().then(setConfig).catch(() => {});
    } catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); Alert.alert('Init failed', msg); }
  }
  return (
    <View className="flex-1 bg-background">
      <Header title="Admin" subtitle="Manage teams and picks" />
      <View className="p-4 gap-4">
        <Card title="Platform Config">
          <Text className="text-text/60">{config ? `Exists: ${config.exists} • Fee: ${config.platformFeeBps ?? '—'} bps` : 'Loading...'}</Text>
          <Text className="text-text/60">{net ? `USDC: ${net.usdcMint.slice(0,6)}…${net.usdcMint.slice(-4)} • Program: ${net.bettingProgramId.slice(0,6)}…${net.bettingProgramId.slice(-4)}` : ''}</Text>
          <View className="h-2" />
          <Input label="Fee Bps" value={fee} onChangeText={setFee} keyboardType="number-pad" />
          <View className="h-2" />
          <Input label="USDC Mint (optional)" value={usdc} onChangeText={setUsdc} />
          <View className="h-2" />
          <Button title="Initialize Platform" onPress={onInitPlatform} />
        </Card>
        <Card title="Post Pick" description="Create a VantaPick (tipster)">
          <Input label="Odds (bps)" value={odds} onChangeText={setOdds} keyboardType="number-pad" />
          <View className="h-2" />
          <Input label="Kickoff (epoch secs)" value={kickoff} onChangeText={setKickoff} keyboardType="number-pad" />
          <View className="h-2" />
          <Input label="Market Hash (0x...)" value={marketHash} onChangeText={setMarketHash} />
          <View className="h-2" />
          <Input label="Nonce" value={nonce} onChangeText={setNonce} keyboardType="number-pad" />
          <Button title="Post Pick" className="mt-3" onPress={onPostPick} />
        </Card>
        <Card title="Access Flags" description="Gate picks & feature toggles">
          <Text className="text-text/60">Min Stake (USDC): 100.00 (sets access_min_stake_usdc)</Text>
          <Text className="text-text/60">Public Picks: false</Text>
          <Button title="Save Defaults" onPress={onSaveFlags} className="mt-2" />
          <View className="mt-3">
            <Text className="text-text/60 text-xs">Existing Flags:</Text>
            {flags.map((f: any) => (
              <Text key={String(f.key)} className="text-text/80 text-xs">{String(f.key)} = {String(f.value)}</Text>
            ))}
          </View>
        </Card>
      </View>
    </View>
  );
}
