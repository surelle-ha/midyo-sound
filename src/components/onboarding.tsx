import { useState } from 'react';
import { ActivityIndicator, Modal, Text, TextInput, View } from 'react-native';
import { ArrowRight, Bluetooth, Check, Headphones, Sparkles } from 'lucide-react-native';
import { Action, colors, Kicker } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';
import { useExperience } from '@/hooks/use-experience';
import { profiles } from '@/audio/preferences';

export function Onboarding() {
  const { data, loaded, change } = useExperience();
  const { preferences, change: personalize } = useListening();
  const { available, state, issue, startScan, stopScan } = useBluetooth();
  const [step, setStep] = useState(0);
  const titles = ['Welcome to Midyo', 'Make it yours', 'Find your sound', 'Bluetooth and access', 'You’re ready'];
  return <Modal visible={!loaded || !data.onboarded} animationType="fade">
    <View className="flex-1 justify-center bg-canvas px-7 py-16">
      {!loaded ? <ActivityIndicator color={colors.accent} /> : <>
        <View className="mb-7 size-20 items-center justify-center rounded-[27px] bg-panel"><Headphones size={38} color={colors.accent} /></View>
        <Kicker>{'GET STARTED · ' + (step + 1) + ' / 5'}</Kicker>
        <Text className="my-4 text-[35px] font-bold text-ink">{titles[step]}</Text>
        {step === 0 && <Text className="mb-8 text-base leading-7 text-muted">Get to know your audio devices, personalize your sound, and build mindful listening habits.</Text>}
        {step === 1 && <TextInput accessibilityLabel="Your name" placeholder="Your name" placeholderTextColor={colors.muted} value={preferences.name} onChangeText={name => personalize({ name })} maxLength={40} className="mb-6 min-h-14 rounded-2xl bg-panel px-4 text-lg text-ink" />}
        {step === 2 && <View className="mb-5 gap-2">{profiles.map(profile => <Action key={profile.name} label={profile.name} icon={preferences.profile === profile.name ? Check : Sparkles} secondary onPress={() => personalize({ profile: profile.name, gains: [...profile.gains] })} />)}</View>}
        {step === 3 && <View className="mb-5 gap-3">
          <Text className="text-sm leading-6 text-muted">{available ? 'Bluetooth available. Grant Nearby devices access to find your gear.' : 'Bluetooth requires a native Android or iOS build.'}</Text>
          <Action label="Check Bluetooth and permissions" icon={Bluetooth} onPress={() => void startScan()} />
          <Text className="text-sm text-muted">{issue?.message ?? state}</Text>
        </View>}
        {step === 4 && <Text className="mb-7 text-base leading-7 text-muted">Connect a device in Discover. Notification and movement permissions can be enabled in Me → Settings whenever you’re ready.</Text>}
        <Action label={step === 4 ? 'Start listening' : 'Continue'} icon={ArrowRight} onPress={() => {
          stopScan();
          if (step === 4) { change({ onboarded: true }); setStep(0); } else setStep(step + 1);
        }} />
      </>}
    </View>
  </Modal>;
}
