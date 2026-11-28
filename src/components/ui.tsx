import type { LucideIcon } from 'lucide-react-native';
import Constants from 'expo-constants';
import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, type GestureResponderHandlers } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const colors = {
  canvas: '#111017',
  panel: '#1b1924',
  edge: '#312d40',
  ink: '#f6f3ff',
  muted: '#b4aec4',
  accent: '#c8b9ff',
  mint: '#9de7c3',
  alert: '#ffbbaf',
};

export function Page({ children, gestureHandlers }: PropsWithChildren<{ gestureHandlers?: GestureResponderHandlers }>) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      {...gestureHandlers}
      className="flex-1 bg-canvas"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      overScrollMode="never"
      bounces={false}
      contentContainerStyle={{ flexGrow: 1, paddingTop: top + 14, paddingHorizontal: 22, paddingBottom: bottom + 24 }}
    >
      <View className="mx-auto w-full max-w-[560px]">{children}</View>
      <VersionFooter />
    </ScrollView>
  );
}

export function VersionFooter() {
  const version = Constants.expoConfig?.version;
  if (!version) return null;
  return <Text className="mt-auto pt-6 text-center text-[11px] text-muted">Version {version}</Text>;
}

export function IconTile({ icon: Icon, size = 20 }: { icon: LucideIcon; size?: number }) {
  return (
    <View className="size-11 items-center justify-center rounded-[14px] bg-[#2b233c]">
      <Icon size={size} color={colors.accent} strokeWidth={1.8} />
    </View>
  );
}

export function Kicker({ children }: PropsWithChildren) {
  return <Text className="text-[11px] font-bold tracking-[2px] text-accent">{children}</Text>;
}

export function Action({ label, icon: Icon, onPress, secondary = false, disabled = false, busy = false }: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  const color = secondary ? colors.accent : '#201637';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      className={secondary
        ? 'min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-edge bg-panel px-4 py-3'
        : 'min-h-13 flex-row items-center justify-center gap-2.5 rounded-2xl bg-accent px-4 py-3'}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => (pressed || disabled ? { opacity: disabled ? 0.55 : 0.82 } : undefined)}
    >
      {busy ? <ActivityIndicator color={color} size="small" /> : <Icon size={18} color={color} strokeWidth={2.2} />}
      <Text style={{ color }} className="shrink text-center text-[15px] font-bold">{label}</Text>
    </Pressable>
  );
}

export function Notice({ children }: PropsWithChildren) {
  return (
    <View className="rounded-2xl border border-[#654644] bg-[#2b2025] p-4">
      <Text accessibilityLiveRegion="polite" className="text-sm leading-5 text-alert">{children}</Text>
    </View>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" className="text-[19px] font-bold tracking-[-0.35px] text-ink">{children}</Text>;
}
