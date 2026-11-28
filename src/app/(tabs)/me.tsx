import { router } from 'expo-router';
import { Code2, ChartNoAxesColumnIncreasing, CircleHelp, Settings2, SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { MenuItem } from '@/components/me-ui';
import { SoundDNA } from '@/components/sound-dna';
import { AchievementSheet } from '@/components/achievement-sheet';
import { Page } from '@/components/ui';

export default function MeScreen() {
  const [showAchievements, setShowAchievements] = useState(false);

  return (
    <Page>
      <Text accessibilityRole="header" className="mb-5 text-[37px] font-bold tracking-[-1.6px] text-ink">Me</Text>
      <SoundDNA openAchievements={() => setShowAchievements(true)} />
      <AchievementSheet visible={showAchievements} close={() => setShowAchievements(false)} />
      <View className="gap-2.5"><MenuItem title="Developer" subtitle="Reset app data and onboarding" icon={Code2} onPress={() => router.push("/me/developer")} />
        <MenuItem title="Settings" subtitle="Name, device type, and reminders" icon={Settings2} onPress={() => router.navigate('/me/settings')} />
        <MenuItem title="Sound profiles" subtitle="Equalizer presets and custom tuning" icon={SlidersHorizontal} onPress={() => router.navigate('/me/profiles')} />
        <MenuItem title="Listening data" subtitle="Daily and total Bluetooth listening time" icon={ChartNoAxesColumnIncreasing} onPress={() => router.navigate('/me/data')} />
        <MenuItem title="Guide" subtitle="Pairing, battery readings, and media compatibility" icon={CircleHelp} onPress={() => router.navigate('/me/guide')} />
      </View>
    </Page>
  );
}
