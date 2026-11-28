import { Award, Lock, X } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { achievements } from '@/audio/achievements';
import { BottomSheet } from '@/components/bottom-sheet';
import { Action, colors, IconTile } from '@/components/ui';
import { useExperience } from '@/hooks/use-experience';

export function AchievementSheet({ visible, close }: { visible: boolean; close: () => void }) {
  const { data, achievementProgress } = useExperience();
  const earnedCount = achievements.filter(item => data.earned[item.id]).length;
  const ordered = [...achievements].sort((a, b) => Number(Boolean(data.earned[b.id])) - Number(Boolean(data.earned[a.id])));

  return <BottomSheet title="Achievements" visible={visible} close={close}>
    <Text className="text-sm font-semibold text-accent">{earnedCount} of {achievements.length} earned</Text>
    {ordered.map(item => {
      const earnedAt = data.earned[item.id];
      const progress = Math.min(achievementProgress[item.id], item.target);
      return <View key={item.id} className="flex-row items-center gap-3 rounded-2xl border border-edge bg-canvas p-3">
        <IconTile icon={earnedAt ? Award : Lock} size={18} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-bold text-ink">{item.name}</Text>
          <Text className="text-xs leading-5 text-muted">{item.description}</Text>
          <Text style={{ color: earnedAt ? colors.mint : colors.muted }} className="text-xs">
            {earnedAt ? 'Earned ' + new Date(earnedAt).toLocaleDateString()
              : item.target > 1 ? progress + ' / ' + item.target : 'Locked'}
          </Text>
        </View>
      </View>;
    })}
    <Action label="Close" icon={X} secondary onPress={close} />
  </BottomSheet>;
}
