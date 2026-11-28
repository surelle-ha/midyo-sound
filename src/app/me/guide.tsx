import { router } from 'expo-router';
import { AudioLines, BatteryMedium, Bluetooth, Footprints, ScanLine } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { MePage } from '@/components/me-ui';
import { Action, IconTile, SectionTitle } from '@/components/ui';

const topics = [
  { icon: Bluetooth, title: 'Connect earbuds or headphones', body: 'Pair for audio in your phone’s Bluetooth settings. Discover can also connect to Bluetooth LE devices that share readings with Midyo.' },
  { icon: BatteryMedium, title: 'Left, right, and case', body: 'Midyo shows each charge level when the device reports it with a component label. Some devices only share one battery reading or use manufacturer-specific services.' },
  { icon: AudioLines, title: 'Use the equalizer with media', body: 'On Android, enable the equalizer, connect your Bluetooth audio device, then start playback in an app that shares an audio-effects session.' },
  { icon: Footprints, title: 'Watch your surroundings', body: 'Motion reminders estimate walking or running from your phone’s step sensor while Midyo is open. Listening time is an estimate based on Android Bluetooth media activity.' },
];

export default function GuideScreen() {
  return (
    <MePage title="Guide" subtitle="Connect your gear and see what it shares.">
      {topics.map(({ icon, title, body }) => (
        <View key={title} className="gap-3 rounded-[24px] border border-edge bg-panel p-4">
          <View className="flex-row items-center gap-3"><IconTile icon={icon} /><View className="flex-1"><SectionTitle>{title}</SectionTitle></View></View>
          <Text className="text-sm leading-6 text-muted">{body}</Text>
        </View>
      ))}
      <Action label="Go to Discover" icon={ScanLine} onPress={() => router.navigate('/discover')} />
    </MePage>
  );
}
