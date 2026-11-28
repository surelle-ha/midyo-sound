import { Text, View } from 'react-native';
import { useExperience } from '@/hooks/use-experience';
import { useListening } from '@/hooks/use-listening';
import { PreferenceSwitch } from '@/components/me-ui';
import { SectionTitle, Action } from '@/components/ui';
import { Clock3 } from 'lucide-react-native';
export function Wellness() {
  const { data, change } = useExperience();
  const { warning, audio, preferences, changeMotion } = useListening();
  const minutes = Math.floor((audio?.todaySeconds ?? 0) / 60);
  return <View className="gap-3">
    <PreferenceSwitch title="Movement awareness" description="Walking and running reminders while listening." value={preferences.motion} onChange={value => void changeMotion(value)} />
    <PreferenceSwitch title="Listening reminders" description="Show a reminder when your daily listening goal is reached." value={data.wellness} onChange={wellness => change({ wellness })} />
    <View className="gap-3 rounded-[24px] border border-edge bg-panel p-4">
      <SectionTitle>Mindful listening</SectionTitle>
      <Text className="text-sm leading-6 text-muted">{warning ?? 'Keep aware of traffic and surroundings. Pause audio before crossing busy roads.'}</Text>
      <Text className="text-lg font-bold text-ink">{minutes} / {data.dailyMinutes} min today</Text>
      <Action label={'Daily goal Â· ' + data.dailyMinutes + ' min'} icon={Clock3} secondary onPress={() => change({ dailyMinutes: data.dailyMinutes === 120 ? 60 : data.dailyMinutes === 60 ? 180 : 120 })} />
      {data.wellness && minutes >= data.dailyMinutes && <Text accessibilityLiveRegion="polite" className="text-sm text-alert">Youâ€™ve reached your daily goal. Consider a quiet break.</Text>}
      <Action label={'Break interval · ' + data.breakMinutes + ' min'} icon={Clock3} secondary onPress={() => change({ breakMinutes: data.breakMinutes === 60 ? 30 : 60 })} />
      {data.wellness && minutes > 0 && minutes % data.breakMinutes < 3 && minutes >= data.breakMinutes && <Text className="text-sm text-mint">It’s a good time for a quiet break.</Text>}
      <Text className="text-xs leading-5 text-muted">Listening time does not measure sound exposure or hearing safety.</Text>
    </View>
    <SectionTitle>Movement log</SectionTitle>
    {!data.logs.length && <Text className="text-sm text-muted">Movement reminders will appear here.</Text>}
    {data.logs.slice(0, 8).map(log => <View key={log.time} className="rounded-2xl bg-panel p-3"><Text className="text-xs text-muted">{new Date(log.time).toLocaleString()}</Text><Text className="mt-1 text-sm text-ink">{log.message}</Text></View>)}
  </View>;
}
