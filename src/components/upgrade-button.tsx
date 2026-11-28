import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { Pressable, Text } from 'react-native';
import { colors } from '@/components/ui';

export function UpgradeButton() {
  return <Pressable accessibilityRole="button" onPress={() => router.push('/upgrade')}
    className="min-h-11 flex-row items-center gap-1.5 rounded-full border border-edge bg-panel px-3">
    <Sparkles color={colors.accent} size={15} />
    <Text className="text-xs font-bold text-accent">Upgrade</Text>
  </Pressable>;
}
