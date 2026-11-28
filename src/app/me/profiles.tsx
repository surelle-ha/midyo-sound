import { Check, CirclePlus, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { profiles } from '@/audio/preferences';
import { MePage } from '@/components/me-ui';
import { Action, colors, IconTile, SectionTitle } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

export default function ProfilesScreen() {
  const { ready, preferences, change, saveProfile, deleteProfile } = useListening();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  function submit() {
    const issue = saveProfile(name);
    setError(issue);
    if (!issue) {
      setName('');
      setCreating(false);
    }
  }

  return (
    <MePage title="Sound profiles" subtitle="Save and switch between equalizer settings.">
      {!creating ? <Action label="Create sound profile" icon={CirclePlus} disabled={!ready} onPress={() => setCreating(true)} /> : (
        <View className="gap-3 rounded-2xl border border-edge bg-panel p-3">
          <Text className="text-sm font-bold text-ink">Name your profile</Text>
          <Text className="text-xs leading-5 text-muted">Your current five-band settings will be saved with it.</Text>
          <TextInput
            accessibilityLabel="Profile name" placeholder="Profile name" placeholderTextColor={colors.muted}
            className="min-h-11 rounded-xl bg-canvas px-3 text-sm text-ink"
            maxLength={32} value={name} onChangeText={(value) => { setName(value); setError(null); }}
            returnKeyType="done" onSubmitEditing={submit}
          />
          {error && <Text accessibilityLiveRegion="polite" className="text-xs text-alert">{error}</Text>}
          <Action label="Save profile" icon={Check} onPress={submit} />
          <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center" onPress={() => { setCreating(false); setName(''); setError(null); }}>
            <Text className="text-sm font-semibold text-muted">Cancel</Text>
          </Pressable>
        </View>
      )}
      {preferences.customProfiles.length > 0 && (
        <View className="gap-2">
          <SectionTitle>Saved profiles</SectionTitle>
          {preferences.customProfiles.map(({ name, gains }) => {
            const selected = preferences.profile === name;
            return (
              <View key={name} className={selected ? 'flex-row items-center rounded-2xl border border-accent bg-panel px-3' : 'flex-row items-center rounded-2xl border border-edge bg-panel px-3'}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={() => change({ profile: name, gains: [...gains] })} className="min-w-0 flex-1 flex-row items-center gap-3 py-3">
                  <IconTile icon={SlidersHorizontal} />
                  <Text className="flex-1 text-sm font-bold text-ink">{name}</Text>
                  {selected && <Check color={colors.accent} size={19} />}
                </Pressable>
                <Pressable
                  accessibilityRole="button" accessibilityLabel={'Delete ' + name} className="ml-1 size-11 items-center justify-center"
                  onPress={() => Alert.alert('Delete sound profile?', name, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteProfile(name) },
                  ])}
                >
                  <Trash2 size={17} color={colors.muted} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
      <View className="gap-2">
        <SectionTitle>Presets</SectionTitle>
        {profiles.map(({ name, gains, detail }) => {
          const selected = preferences.profile === name;
          return (
            <Pressable
              key={name} accessibilityRole="button" accessibilityState={{ selected }} disabled={!ready}
              onPress={() => change({ profile: name, gains: [...gains] })}
              className={selected ? 'flex-row items-center gap-3 rounded-2xl border border-accent bg-panel p-3' : 'flex-row items-center gap-3 rounded-2xl border border-edge bg-panel p-3'}
            >
              <IconTile icon={SlidersHorizontal} />
              <View className="min-w-0 flex-1 gap-1">
                <Text className="text-sm font-bold text-ink">{name}</Text>
                <Text className="text-xs leading-4 text-muted">{detail}</Text>
              </View>
              {selected && <Check color={colors.accent} size={19} />}
            </Pressable>
          );
        })}
      </View>
    </MePage>
  );
}
