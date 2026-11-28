import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { AudioLines, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Animated, Pressable, Switch, Text, View } from 'react-native';

import { nativeAudio } from '@/audio/native-audio';
import { frequencies } from '@/audio/preferences';
import { colors, IconTile, SectionTitle } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

export function Equalizer() {
  const { audio, supported, ready, preferences, change, updateBand } = useListening();
  const [advanced, setAdvanced] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fade] = useState(() => new Animated.Value(1));
  const [drag, setDrag] = useState<{ band: number; gain: number } | null>(null);
  const canEqualize = audio?.equalizerSupported === true;
  const status = audio?.equalizerActive ? 'Active on media' :
    !preferences.equalizer ? 'Off' : !audio?.route ? 'Waiting for Bluetooth audio' : 'Waiting for a compatible player';

  return (
    <Animated.View style={{ opacity: fade }} className="gap-4 rounded-[24px] border border-edge bg-panel p-4">
      <View className="flex-row items-center gap-3">
        <IconTile icon={AudioLines} />
        <View className="min-w-0 flex-1 gap-1">
          <SectionTitle>Equalizer</SectionTitle>
          <Text className={audio?.equalizerActive ? 'text-xs font-bold text-mint' : 'text-xs text-muted'}>{status}</Text>
        </View>
        <Switch accessibilityLabel="Equalizer" value={preferences.equalizer} disabled={!ready || !canEqualize} onValueChange={(equalizer) => {
          change({ equalizer });
          setToast(equalizer ? 'Equalizer enabled' : 'Equalizer disabled');
          void nativeAudio?.cue();
          Animated.sequence([
            Animated.timing(fade, { toValue: 0.65, duration: 100, useNativeDriver: true }),
            Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
          ]).start();
        }} trackColor={{ true: colors.accent, false: colors.edge }} thumbColor={colors.ink} />
      </View>

      {toast && <Pressable onPress={() => setToast(null)} accessibilityRole="button"><Text accessibilityLiveRegion="polite" className="text-sm text-mint">{toast}</Text></Pressable>}
      <View className="flex-row items-center justify-between"><Text className="text-sm text-muted">{advanced ? 'Advanced tuning' : 'Simple tuning'}</Text><Switch accessibilityLabel="Advanced equalizer" value={advanced} onValueChange={setAdvanced} /></View>
      {supported ? (
        <>
          <Pressable accessibilityRole="button" className="min-h-12 flex-row items-center justify-between gap-2 rounded-2xl border border-edge bg-canvas px-3" onPress={() => router.push('/me/profiles')}>
            <Text className="text-xs font-semibold text-muted">Sound profile</Text>
            <Text className="ml-auto shrink font-semibold text-accent" numberOfLines={1}>{preferences.profile}</Text>
            <ChevronRight color={colors.accent} size={16} />
          </Pressable>
          {canEqualize ? (
            <View className="gap-2">
              {frequencies.map((frequency, index) => {
                if (!advanced && index !== 0 && index !== 2 && index !== 4) return null;
                const gain = drag?.band === index ? drag.gain : preferences.gains[index];
                return (
                  <View key={frequency} className="flex-row items-center gap-2">
                    <Text className="w-[61px] text-xs text-muted">{advanced ? frequency : index === 0 ? 'Bass' : index === 2 ? 'Mids' : 'Treble'}</Text>
                    <Slider
                      accessibilityLabel={frequency + ' gain'}
                      minimumValue={-12}
                      maximumValue={12}
                      step={1}
                      value={preferences.gains[index]}
                      minimumTrackTintColor={colors.accent}
                      maximumTrackTintColor={colors.edge}
                      thumbTintColor={colors.accent}
                      disabled={!preferences.equalizer}
                      style={{ flex: 1 }}
                      onValueChange={(gain) => setDrag({ band: index, gain })}
                      onSlidingComplete={(value) => {
                        updateBand(index, value);
                        setDrag(null);
                      }}
                    />
                    <Text className="w-[49px] text-right text-xs font-semibold text-ink">{gain > 0 ? '+' : ''}{gain} dB</Text>
                  </View>
                );
              })}
            </View>
          ) : <Text className="text-sm leading-5 text-muted">An Android equalizer is unavailable on this device.</Text>}
          <Text className="text-xs leading-5 text-muted">Start playback in a media app that shares its Android audio-effects session.</Text>
        </>
      ) : <Text className="text-sm leading-5 text-muted">Media equalization is available in the Android app.</Text>}
    </Animated.View>
  );
}
