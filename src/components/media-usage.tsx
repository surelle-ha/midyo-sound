import { Music2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { nativeAudio, type AudioStatus } from '@/audio/native-audio';
import { IconTile, SectionTitle } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

function MediaAppRow({ app }: { app: AudioStatus['apps'][number] }) {
  const { packageName, name, seconds } = app;
  const [icon, setIcon] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void nativeAudio?.getMediaAppIcon?.(packageName).then(uri => {
      if (active) setIcon(uri);
    }).catch(() => {});
    return () => { active = false; };
  }, [packageName]);

  return <View className="flex-row items-center gap-3 rounded-2xl bg-panel p-4">
    {icon ? <Image source={{ uri: icon }} accessible={false} style={{ width: 44, height: 44 }} /> : <IconTile icon={Music2} />}
    <View className="min-w-0 flex-1">
      <Text className="font-bold text-ink">{name}</Text>
      <Text className="mt-1 text-sm text-muted">{Math.floor(seconds / 60)} min {seconds % 60}s observed</Text>
    </View>
  </View>;
}

export function MediaUsageList({ heading = true }: { heading?: boolean }) {
  const { audio } = useListening();
  const apps = [...(audio?.apps ?? [])].sort((a, b) => b.seconds - a.seconds);
  const total = apps.reduce((sum, app) => sum + app.seconds, 0);
  return <View className="gap-3">
    {heading && <SectionTitle>Media usage</SectionTitle>}
    {apps.length ? <Text className="text-sm text-muted">
      {Math.floor(total / 60)} min {total % 60}s tracked · {apps.length} {apps.length === 1 ? 'app' : 'apps'}
    </Text> : <Text className="text-sm leading-6 text-muted">
      Play media through Bluetooth in a compatible app to see its listening time here.
    </Text>}
    {apps.map(app => <MediaAppRow key={app.packageName} app={app} />)}
  </View>;
}
