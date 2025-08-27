import { Text, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';

export function NetworkBanner() {
  const net = useNetInfo();
  if (net.isConnected !== false) return null;
  return (
    <View className="bg-red-900/70">
      <Text className="text-red-100 text-center py-1">Offline — some actions unavailable</Text>
    </View>
  );
}
