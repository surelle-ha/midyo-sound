import { Stack } from 'expo-router';
import { colors } from '@/components/ui';

export default function MeLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />;
}
