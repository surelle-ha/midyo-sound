import { ChartNoAxesColumnIncreasing, Clock3 } from 'lucide-react-native';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { IconTile, SectionTitle } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

function duration(seconds: number) {
  if (seconds < 60) return seconds + 's';
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? minutes + 'm' : Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm';
}

export function ListeningStats({ chart = false }: { chart?: boolean }) {
  const { audio, preferences, supported } = useListening();
  const route = chart ? null : audio?.route;
  const today = route ? audio?.deviceTodaySeconds : audio?.todaySeconds;
  const total = route ? audio?.deviceTotalSeconds : audio?.totalSeconds;
  const week = audio?.week ?? [];
  const max = Math.max(60, ...week.map(({ seconds }) => seconds));

  return (
    <View className="gap-4 rounded-[24px] border border-edge bg-panel p-4">
      <View className="flex-row items-center gap-3">
        <IconTile icon={Clock3} />
        <View className="min-w-0 flex-1 gap-1">
          <SectionTitle>Listening time</SectionTitle>
          <Text className="text-xs text-muted">{route?.name ?? (audio?.playing ? 'Bluetooth media playing' : 'Time with Bluetooth media')}</Text>
        </View>
        <Pressable accessibilityLabel="Media app statistics" accessibilityRole="button" onPress={() => router.push("/me/media")} className="size-11 items-center justify-center"><ChartNoAxesColumnIncreasing size={20} color="#c8b9ff" /></Pressable>
        {audio?.playing && <View className="size-2.5 rounded-full bg-mint" />}
      </View>
      {!supported ? (
        <Text className="text-sm text-muted">System listening time is available in the Android app.</Text>
      ) : (
        <>
          <View className="flex-row gap-2">
            <View className="flex-1 gap-1 rounded-2xl bg-canvas p-3">
              <Text className="text-xs font-medium text-muted">Today</Text>
              <Text className="text-[23px] font-bold tracking-[-0.6px] text-ink">{duration(today ?? 0)}</Text>
            </View>
            <View className="flex-1 gap-1 rounded-2xl bg-canvas p-3">
              <Text className="text-xs font-medium text-muted">All time</Text>
              <Text className="text-[23px] font-bold tracking-[-0.6px] text-ink">{duration(total ?? 0)}</Text>
            </View>
          </View>
          {chart && week.length > 0 && (
            <View className="gap-2">
              <Text className="text-xs font-semibold text-muted">Last seven days</Text>
              <View className="flex-row justify-between gap-2">
                {week.map(({ date, seconds }) => {
                  const weekday = new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' });
                  return (
                    <View key={date} accessibilityLabel={weekday + ', ' + duration(seconds)} accessible className="flex-1 items-center gap-2">
                      <View className="h-[64px] w-full items-center justify-end rounded-lg bg-canvas py-1">
                        <View className="w-2/3 rounded-md bg-accent" style={{ height: Math.max(3, Math.round(seconds / max * 54)), opacity: seconds ? 1 : 0.25 }} />
                      </View>
                      <Text className="text-[10px] font-semibold text-muted">{weekday}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
          <Text className="text-xs leading-5 text-muted">{preferences.history ? 'Estimated while Midyo monitors Bluetooth media playback.' : 'History tracking is paused in Settings.'}</Text>
        </>
      )}
    </View>
  );
}
