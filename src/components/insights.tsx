import { Text, View } from 'react-native';
import { useExperience } from '@/hooks/use-experience';
import { SectionTitle } from '@/components/ui';
import { ListeningStats } from '@/components/listening-stats';
import { MediaUsageList } from '@/components/media-usage';
import { useListening } from '@/hooks/use-listening';

export function Insights() {
  const { current, level, prediction } = useExperience();
  const { preferences } = useListening();
  const observedDrop = current?.samples.some((sample, i, readings) =>
    i > 0 && readings[i - 1].level > sample.level);
  const status = level == null ? 'Waiting for a battery reading'
    : !preferences.history ? 'Listening history is off'
    : !observedDrop ? 'Waiting for the battery to drop'
    : 'Collecting more listening data';
  const detail = level == null ? 'Connect a device that reports its earbud or headphone battery level.'
    : !preferences.history ? 'Turn on Track listening time in Settings to calculate an estimate.'
    : !observedDrop ? 'Midyo has to observe a battery drop to estimate how quickly your device uses power.'
    : 'Midyo needs at least five minutes of measured playback in a discharge cycle that includes a battery drop.';
  const estimate = prediction && (prediction.hours >= 1
    ? 'About ' + prediction.hours.toFixed(1) + ' hours left'
    : 'About ' + Math.ceil(prediction.hours * 60) + ' min left');

  return <View className="gap-4">
    <MediaUsageList />
    <ListeningStats />
    <View className="gap-3 rounded-[24px] border border-edge bg-panel p-4">
      <SectionTitle>Smart battery prediction</SectionTitle>
      <Text className="text-[24px] font-bold text-accent">{estimate || status}</Text>
      <Text className="text-sm leading-6 text-muted">{prediction
        ? prediction.rate.toFixed(1) + '% per listening hour, based on ' + prediction.minutesObserved + ' min of playback.'
        : detail}</Text>
    </View>
  </View>;
}
