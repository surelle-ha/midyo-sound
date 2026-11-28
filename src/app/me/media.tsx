import { Text, View } from 'react-native';
import { MePage } from '@/components/me-ui';
import { useListening } from '@/hooks/use-listening';
export default function MediaUsage() {
  const { audio } = useListening();
  return <MePage title="Media usage" subtitle="Apps identified through Android audio-effects sessions.">
    {!audio?.apps?.length && <Text className="text-sm leading-6 text-muted">No identifiable player sessions yet. Start media in a compatible app. Android does not expose every player’s identity.</Text>}
    {audio?.apps?.map(app => <View key={app.packageName} className="rounded-2xl bg-panel p-4"><Text className="font-bold text-ink">{app.name}</Text><Text className="mt-1 text-sm text-muted">{Math.floor(app.seconds / 60)} min {app.seconds % 60}s observed</Text></View>)}
  </MePage>;
}
