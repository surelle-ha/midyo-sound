import { router } from 'expo-router';
import { Code2, ChartNoAxesColumnIncreasing, CircleHelp, Settings2, SlidersHorizontal, UserRound } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { MenuItem } from '@/components/me-ui';
import { SoundDNA } from '@/components/sound-dna';
import { Page } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

export default function MeScreen() {
  const { preferences } = useListening();

  return (
    <Page>
      <Text accessibilityRole="header" className="mb-5 text-[37px] font-bold tracking-[-1.6px] text-ink">Me</Text>
      <View className="mb-5 flex-row items-center gap-3 rounded-[24px] border border-[#44364f] bg-[#221a33] p-4">
        <View className="size-14 items-center justify-center rounded-[19px] bg-accent">
          <UserRound color="#201637" size={27} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-xl font-bold text-ink">{preferences.name.trim() || 'My profile'}</Text>
          <Text className="text-sm text-muted">Stored on this device</Text>
        </View>
      </View>
      <SoundDNA /><View className="gap-2.5"><MenuItem title="Developer" subtitle="Reset app data and onboarding" icon={Code2} onPress={() => router.push("/me/developer")} />
        <MenuItem title="Settings" subtitle="Name, device type, and reminders" icon={Settings2} onPress={() => router.navigate('/me/settings')} />
        <MenuItem title="Sound profiles" subtitle="Equalizer presets and custom tuning" icon={SlidersHorizontal} onPress={() => router.navigate('/me/profiles')} />
        <MenuItem title="Listening data" subtitle="Daily and total Bluetooth listening time" icon={ChartNoAxesColumnIncreasing} onPress={() => router.navigate('/me/data')} />
        <MenuItem title="Guide" subtitle="Pairing, battery readings, and media compatibility" icon={CircleHelp} onPress={() => router.navigate('/me/guide')} />
      </View>
    </Page>
  );
}
