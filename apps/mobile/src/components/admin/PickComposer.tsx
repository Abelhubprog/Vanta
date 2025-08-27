import { useState } from 'react';
import { View, TextInput, Pressable, Text } from 'react-native';
import { useAuthToken } from '../../auth/useAuthToken';
import { useImpersonationId } from '../../state/useImpersonationId';
import { createPick } from '../../api/picks';

export function PickComposer({ teamId }: { teamId: string }) {
  const token = useAuthToken();
  const imp = useImpersonationId();
  const [match, setMatch] = useState('');
  const [market, setMarket] = useState('Over 2.5');
  const [odds, setOdds] = useState('1.85');
  const [timeUK, setTimeUK] = useState('2025-08-12T19:45:00Z');

  async function save() {
    await createPick(token, {
      teamId,
      match_data: match,
      sport_type: 'Football',
      market_type: market,
      odds: Number(odds),
      match_time: timeUK
    }, imp || undefined);
  }

  return (
    <View>
      <TextInput placeholder="Chelsea vs Everton" onChangeText={setMatch} />
      <TextInput placeholder="Over/Under / BTTS / ..." onChangeText={setMarket} />
      <TextInput placeholder="@1.85" keyboardType="decimal-pad" onChangeText={setOdds} />
      <Pressable onPress={save}><Text>Publish pick</Text></Pressable>
    </View>
  );
}
