import { Tabs } from "expo-router";
import { Text } from "react-native";
import { Feather } from '@expo/vector-icons';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#22c55e",
        tabBarStyle: { backgroundColor: "#0b0f14", borderTopColor: "#1f2937" }
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarLabel: ({ color }) => <Text style={{ color }}>Home</Text>, tabBarIcon: ({ color, size }) => <Feather name="home" color={color} size={size} /> }} />
      <Tabs.Screen name="vanta-picks" options={{ title: "Picks", tabBarLabel: ({ color }) => <Text style={{ color }}>Picks</Text>, tabBarIcon: ({ color, size }) => <Feather name="list" color={color} size={size} /> }} />
      <Tabs.Screen name="place-bet" options={{ title: "Bet", tabBarLabel: ({ color }) => <Text style={{ color }}>Bet</Text>, tabBarIcon: ({ color, size }) => <Feather name="shopping-cart" color={color} size={size} /> }} />
      <Tabs.Screen name="my-bets" options={{ title: "Bets", tabBarLabel: ({ color }) => <Text style={{ color }}>Bets</Text>, tabBarIcon: ({ color, size }) => <Feather name="clipboard" color={color} size={size} /> }} />
      <Tabs.Screen name="executor-dashboard" options={{ title: "Exec", tabBarLabel: ({ color }) => <Text style={{ color }}>Exec</Text>, tabBarIcon: ({ color, size }) => <Feather name="zap" color={color} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarLabel: ({ color }) => <Text style={{ color }}>Profile</Text>, tabBarIcon: ({ color, size }) => <Feather name="user" color={color} size={size} /> }} />
      <Tabs.Screen name="admin" options={{ title: "Admin", tabBarLabel: ({ color }) => <Text style={{ color }}>Admin</Text>, tabBarIcon: ({ color, size }) => <Feather name="settings" color={color} size={size} /> }} />
    </Tabs>
  );
}
