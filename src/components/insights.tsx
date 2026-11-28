import { Text, View } from 'react-native';
import { useExperience } from '@/hooks/use-experience';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { SectionTitle, Action } from '@/components/ui';
import { ListeningStats } from '@/components/listening-stats';
import { router } from 'expo-router';
import { ChartNoAxesColumnIncreasing } from 'lucide-react-native';
export function Insights() {
  const { current } = useExperience();
  const { connection } = useBluetooth();
  const samples = current?.samples ?? [];
  const latest = samples.at(-1);
  const baseline = samples.find(sample => latest && sample.level > latest.level && latest.seconds - sample.seconds >= 600);
  const rate = latest && baseline ? (baseline.level - latest.level) / ((latest.seconds - baseline.seconds) / 3600) : null;
  const level = connection?.telemetry.batteries.find(battery => battery.level != null)?.level;
  const hours = rate && rate > 0 && level != null ? Math.min(48, level / rate) : null;
  return <View className="gap-3">
    <ListeningStats />
    <View className="gap-3 rounded-[24px] border border-edge bg-panel p-4">
      <SectionTitle>Smart battery prediction</SectionTitle>
      <Text className="text-[28px] font-bold text-accent">{hours === null ? 'Learning your battery' : '~' + hours.toFixed(1) + ' hours left'}</Text>
      <Text className="text-sm leading-6 text-muted">{rate ? rate.toFixed(1) + '% consumed per listening hour. Estimate varies with volume and features.' : 'Use this device while battery readings change. At least ten minutes of measured consumption is needed.'}</Text>
      <Text className="text-xs text-muted">{samples.length} recorded battery changes</Text>
    </View>
    <Action label="Media usage" icon={ChartNoAxesColumnIncreasing} secondary onPress={() => router.push('/me/media')} />
  </View>;
}
