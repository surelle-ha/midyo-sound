import { Tabs } from 'expo-router';
import { Headphones, Radar, UserRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/components/ui';

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: '#16141e', borderTopColor: colors.edge, height: 58 + bottom },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      tabBarItemStyle: { paddingVertical: 3 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'My Device', tabBarIcon: ({ color, size }) => <Headphones color={color} size={size} strokeWidth={1.8} /> }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarIcon: ({ color, size }) => <Radar color={color} size={size} strokeWidth={1.8} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} strokeWidth={1.8} /> }} />
    </Tabs>
  );
}
