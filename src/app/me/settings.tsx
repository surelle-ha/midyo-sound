import { Settings2 } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';

import type { Preferences } from '@/audio/preferences';
import { MePage, PreferenceSwitch } from '@/components/me-ui';
import { Action, colors, Notice } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

const modes: { value: Preferences['appearance']; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'earbuds', label: 'Earbuds' },
  { value: 'headphones', label: 'Headphones' },
];

export default function SettingsScreen() {
  const { ready, supported, feedback, preferences, change, changeNotifications, changeMotion, appearance, changeAppearance, deviceLabel } = useListening();
  const [pending, setPending] = useState(false);

  async function request(action: () => Promise<void>) {
    setPending(true);
    try {
      await action();
    } finally {
      setPending(false);
    }
  }

  return (
    <MePage title="Settings">
      <View className="gap-2 rounded-2xl border border-edge bg-panel p-3">
        <Text className="text-sm font-bold text-ink">Display name</Text>
        <TextInput
          accessibilityLabel="Display name"
          value={preferences.name}
          editable={ready}
          maxLength={40}
          onChangeText={(name) => change({ name })}
          placeholder="Your name"
          placeholderTextColor={colors.muted}
          className="min-h-11 rounded-xl bg-canvas px-3 text-sm text-ink"
        />
      </View>
      <View className="gap-2 rounded-2xl border border-edge bg-panel p-3">
        <Text className="text-sm font-bold text-ink">Device type</Text>
        {deviceLabel && <Text className="text-xs text-muted">{deviceLabel}</Text>}
        <View className="flex-row flex-wrap gap-2">
          {modes.map(({ value, label }) => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: appearance === value }} disabled={!ready} onPress={() => changeAppearance(value)}
              className={appearance === value ? 'rounded-xl bg-accent px-3 py-2.5' : 'rounded-xl bg-canvas px-3 py-2.5'}>
              <Text className={appearance === value ? 'font-bold text-canvas' : 'font-semibold text-muted'}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <PreferenceSwitch title="Persistent notification" value={preferences.notifications} disabled={!ready || !supported || pending}
        description={supported ? 'Show the last reported battery and current EQ status while a Bluetooth device is connected.' : 'Available on Android.'}
        onChange={(value) => void request(() => changeNotifications(value))} />
      <PreferenceSwitch title="Movement reminders" value={preferences.motion} disabled={!ready || pending || Platform.OS === 'web'}
        description="Use the phone’s step sensor to show a safety reminder when your pace suggests walking or running."
        onChange={(value) => void request(() => changeMotion(value))} />
      <PreferenceSwitch title="Track listening time" value={preferences.history} disabled={!ready || !supported}
        description={supported ? 'Save an estimate of Bluetooth media playback on this phone.' : 'Available on Android.'}
        onChange={(history) => change({ history })} />
      {feedback && (
        <>
          <Notice>{feedback}</Notice>
          {Platform.OS !== 'web' && <Action label="Open app settings" icon={Settings2} secondary onPress={() => void Linking.openSettings().catch(() => {})} />}
        </>
      )}
    </MePage>
  );
}
