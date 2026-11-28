import { router } from 'expo-router';
import { ArrowLeft, ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { colors, IconTile, Page } from '@/components/ui';

export function MePage({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  return (
    <Page>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="mb-4 size-11 items-center justify-center rounded-2xl border border-edge bg-panel"
        onPress={() => router.canGoBack() ? router.back() : router.navigate('/me')}
      >
        <ArrowLeft color={colors.accent} size={21} />
      </Pressable>
      <Text accessibilityRole="header" className="text-[35px] font-bold tracking-[-1.5px] text-ink">{title}</Text>
      {subtitle && <Text className="mt-1 text-sm leading-5 text-muted">{subtitle}</Text>}
      <View className="mt-5 gap-3">{children}</View>
    </Page>
  );
}

export function MenuItem({ title, subtitle, icon, onPress }: { title: string; subtitle: string; icon: LucideIcon; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-16 flex-row items-center gap-3 rounded-2xl border border-edge bg-panel p-3">
      <IconTile icon={icon} />
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-[15px] font-bold text-ink">{title}</Text>
        <Text className="text-xs leading-4 text-muted">{subtitle}</Text>
      </View>
      <ChevronRight color={colors.muted} size={18} />
    </Pressable>
  );
}

export function PreferenceSwitch({ title, description, value, disabled, onChange }: {
  title: string; description: string; value: boolean; disabled?: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <View className="flex-row items-center gap-2.5 rounded-2xl border border-edge bg-panel p-3">
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-sm font-bold text-ink">{title}</Text>
        <Text className="text-xs leading-5 text-muted">{description}</Text>
      </View>
      <Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.edge }} thumbColor={colors.ink} />
    </View>
  );
}
