import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowRight, Bluetooth, Check, Headphones, Settings2, Sparkles } from 'lucide-react-native';
import { State } from 'react-native-ble-plx';
import { Action, colors, Kicker, Notice, VersionFooter } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';
import { useExperience } from '@/hooks/use-experience';
import { profiles } from '@/audio/preferences';
import { setupAccess, type AccessItem } from '@/audio/setup-access';

export function Onboarding() {
  const { data, loaded, change } = useExperience();
  const { preferences, change: personalize } = useListening();
  const { available, state, issue, ensureBluetooth } = useBluetooth();
  const [step, setStep] = useState(0);
  const [permissions, setPermissions] = useState<AccessItem[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const granted = permissions.length > 0 && permissions.every(item => item.granted);
  const ready = available && state === State.PoweredOn && granted;
  const titles = ['Welcome to Midyo', 'Make it yours', 'Find your sound', 'Bluetooth and access', 'You’re ready'];

  useEffect(() => {
    let mounted = true;
    async function update() {
      if (step < 3) return;
      const next = await setupAccess(false).catch(() => []);
      if (mounted) setPermissions(next);
    }
    void update();
    const subscription = AppState.addEventListener('change', next => { if (next === 'active') void update(); });
    return () => { mounted = false; subscription.remove(); };
  }, [step]);

  async function verify(prompt: boolean) {
    setChecking(true);
    setError(null);
    try {
      const next = await setupAccess(prompt);
      setPermissions(next);
      const bluetooth = await ensureBluetooth(prompt);
      if (!next.every(item => item.granted) || !next.length || !bluetooth) {
        setError('Complete every permission and turn on Bluetooth to continue.');
        return false;
      }
      return true;
    } catch {
      setError('Access could not be verified. Check app permissions in system settings.');
      return false;
    } finally {
      setChecking(false);
    }
  }

  return <Modal visible={!loaded || !data.onboarded} animationType="fade">
    <ScrollView className="flex-1 bg-canvas" bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 60 }}>
      {!loaded ? <ActivityIndicator color={colors.accent} /> : <>
        <View className="mb-7 size-20 items-center justify-center rounded-[27px] bg-panel"><Headphones size={38} color={colors.accent} /></View>
        <Kicker>{'GET STARTED · ' + (step + 1) + ' / 5'}</Kicker>
        <Text className="my-4 text-[35px] font-bold text-ink">{titles[step]}</Text>
        {step === 0 && <Text className="mb-8 text-base leading-7 text-muted">Get to know your audio devices, personalize your sound, and build mindful listening habits.</Text>}
        {step === 1 && <TextInput accessibilityLabel="Your name" placeholder="Your name" placeholderTextColor={colors.muted} value={preferences.name} onChangeText={name => personalize({ name })} maxLength={40} className="mb-6 min-h-14 rounded-2xl bg-panel px-4 text-lg text-ink" />}
        {step === 2 && <View className="mb-5 gap-2">{profiles.map(profile => <Action key={profile.name} label={profile.name} icon={preferences.profile === profile.name ? Check : Sparkles} secondary onPress={() => personalize({ profile: profile.name, gains: [...profile.gains] })} />)}</View>}
        {step === 3 && <View className="mb-5 gap-3">
          <Text className="text-sm leading-6 text-muted">Midyo needs Bluetooth, listening notifications, and motion access. Enable each permission below to complete setup.</Text>
          {[{ label: 'Bluetooth powered on', granted: state === State.PoweredOn }, ...permissions].map(item => <View key={item.label} className="flex-row items-center justify-between gap-3 rounded-xl bg-panel p-3"><Text className="flex-1 text-sm text-ink">{item.label}</Text><Text className={item.granted ? 'text-xs font-bold text-mint' : 'text-xs font-bold text-alert'}>{item.granted ? 'Ready' : 'Required'}</Text></View>)}
          <Action label="Grant access and check Bluetooth" icon={Bluetooth} busy={checking} disabled={checking} onPress={() => void verify(true)} />
          <Action label="App permission settings" icon={Settings2} secondary onPress={() => void Linking.openSettings().catch(() => {})} />
          {Platform.OS === 'android' && <Action label="Bluetooth settings" icon={Bluetooth} secondary onPress={() => void Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch(() => {})} />}
          {(error || issue) && <Notice>{error ?? issue?.message}</Notice>}
        </View>}
        {step === 4 && <Text className="mb-7 text-base leading-7 text-muted">Your setup is complete. Open the device library to use your audio devices.</Text>}
        <Action label={step === 4 ? 'Start listening' : 'Continue'} icon={ArrowRight} disabled={checking || (step === 3 && !ready)} onPress={async () => {
          if (step >= 3 && !await verify(false)) { setStep(3); return; }
          if (step === 4) { change({ onboarded: true }); setStep(0); } else setStep(step + 1);
        }} />
        <VersionFooter />
      </>}
    </ScrollView>
  </Modal>;
}
