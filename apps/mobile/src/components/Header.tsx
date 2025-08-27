import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <SafeAreaView edges={["top"]}>
      <View className="px-4 pt-2 pb-3 border-b border-border bg-background">
        <Text className="text-text text-xl font-bold">{title}</Text>
        {subtitle ? <Text className="text-text/70 text-sm">{subtitle}</Text> : null}
      </View>
    </SafeAreaView>
  );
}
