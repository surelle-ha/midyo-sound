import { BatteryMedium } from 'lucide-react-native';
import { Image, Pressable, Text, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { batteryPart, type Battery, type DeviceKind } from '@/bluetooth/telemetry';
import { nativeAudio } from '@/audio/native-audio';
import { colors } from '@/components/ui';

const images = {
  left: require('@/assets/images/left-bud.png'),
  right: require('@/assets/images/right-bud.png'),
  case: require('@/assets/images/charging-case.png'),
  headphones: require('@/assets/images/headphones.png'),
};

const parts = [
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'case', label: 'Case' },
] as const;

function Level({ label, image, value, wide }: {
  label: string; image: ImageSourcePropType; value?: number | null; wide?: boolean;
}) {
  return (
    <View className="min-w-0 flex-1 items-center gap-1.5">
      <Pressable accessibilityRole="button" accessibilityLabel={'Hold to test ' + label} disabled={!nativeAudio || label === 'Case'} onPressIn={() => { if (label === 'Left' || label === 'Right') void nativeAudio?.startTone(label.toLowerCase()); }} onPressOut={() => void nativeAudio?.stopTone()} className="w-full items-center"><Image source={image} resizeMode="contain" className={wide ? 'h-[168px] w-[220px]' : 'h-[112px] w-full'} accessible={false} /></Pressable>
      <Text className="text-center text-xs font-semibold text-muted">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        {value != null && <BatteryMedium color={colors.mint} size={16} />}
        <Text className="text-center text-[20px] font-bold text-ink" accessibilityLabel={label + (value == null ? ' battery unavailable' : ' ' + value + ' percent')}>
          {value == null ? '—' : value + '%'}
        </Text>
      </View>
    </View>
  );
}

export function DeviceVisual({ name, kind, batteries, connection, routed, onChangeType, glow }: {
  glow?: string;
  name: string;
  kind: DeviceKind;
  batteries: Battery[];
  connection: boolean;
  routed: boolean;
  onChangeType: () => void;
}) {
  const overall = batteries.find(({ label, level }) => !batteryPart(label) && level !== null)?.level;

  return (
    <View className="relative items-center gap-3 pb-4 pt-2">
      <View pointerEvents="none" className="absolute inset-x-0 bottom-0 top-4" accessible={false}>
        <Svg width="100%" height="100%" aria-hidden>
          <Defs>
            <RadialGradient id="device-halo" cx="50%" cy="48%" rx="50%" ry="48%">
              <Stop offset="0" stopColor={glow ?? "#8562DF"} stopOpacity={0.48} />
              <Stop offset="0.53" stopColor="#664399" stopOpacity={0.29} />
              <Stop offset="1" stopColor="#664399" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#device-halo)" />
        </Svg>
      </View>
      <View className="items-center gap-0.5">
        <Text className="text-center text-[19px] font-bold tracking-[-0.45px] text-ink">{name}</Text>
        <Text className={connection || routed ? 'text-xs font-semibold text-mint' : 'text-xs text-muted'}>
          {connection ? 'Live Bluetooth LE readings' : routed ? 'Bluetooth audio output' : 'Ready to connect'}
        </Text>
      </View>
      <View className="w-full flex-row items-end gap-1.5">
        {kind === 'headphones'
          ? <Level label="Battery" image={images.headphones} value={overall} wide />
          : parts.map(({ id, label }) => (
              <Level key={id} label={label} image={images[id]} value={batteries.find((battery) => batteryPart(battery.label) === id)?.level} />
            ))}
      </View>
      {kind === 'earbuds' && overall != null && (
        <View className="flex-row items-center gap-2">
          <BatteryMedium color={colors.mint} size={16} />
          <Text className="text-sm text-muted">Shared battery</Text>
          <Text className="text-sm font-bold text-mint">{overall + '%'}</Text>
        </View>
      )}
      {routed && kind === 'headphones' && <View className="flex-row gap-3">{['left', 'right'].map(side => <Pressable key={side} accessibilityRole="button" accessibilityLabel={'Hold to test ' + side} onPressIn={() => void nativeAudio?.startTone(side)} onPressOut={() => void nativeAudio?.stopTone()} className="rounded-full bg-panel px-5 py-3"><Text className="text-sm text-accent">Hold {side}</Text></Pressable>)}</View>}
      {(connection || routed) && (
        <Pressable accessibilityRole="button" onPress={onChangeType} className="min-h-11 justify-center px-3">
          <Text className="text-xs font-semibold text-accent">Change device type</Text>
        </Pressable>
      )}
    </View>
  );
}
