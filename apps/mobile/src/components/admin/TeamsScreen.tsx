import { useState } from 'react';
import { Pressable, Text, View, Alert } from 'react-native';
import { useAuthToken } from '../../auth/useAuthToken';
import { api } from '../../lib/api';

export function TeamsScreen() {
  const [impersonationId, setImpersonationId] = useState<string | null>(null);
  const token = useAuthToken();

  async function loginAsTeam(teamId: string) {
    const r = await api('/api/admin/impersonate/start', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: { teamId }
    });
    setImpersonationId(r.sessionId);
    Alert.alert('Impersonation active', `Now acting as ${teamId}`);
  }

  async function stop() {
    if (!impersonationId) return;
    await api('/api/admin/impersonate/stop', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: { sessionId: impersonationId }
    });
    setImpersonationId(null);
  }

  return (
    <View>
      {/* render your team list; for each: */}
      <Pressable onPress={() => loginAsTeam('team_123')}>
        <Text>Log in as “John Expert”</Text>
      </Pressable>
      {impersonationId && (
        <Pressable onPress={stop}><Text>Stop impersonating</Text></Pressable>
      )}
    </View>
  );
}
