import { Cpu, Signal, Unplug } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Action, colors, SectionTitle } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';

export function DeviceDashboard() {
  const { connection, disconnect } = useBluetooth();
  if (!connection) return null;
  const { details, signal, services } = connection.telemetry;

  return (
    <View className="gap-3">
      <View className="gap-3 rounded-[24px] border border-edge bg-panel p-4">
        <View className="flex-row items-center gap-2"><Cpu color={colors.accent} size={21} /><SectionTitle>Device details</SectionTitle></View>
        {details.length ? details.map(({ label, value }, index) => (
          <View key={label + index} className="flex-row justify-between gap-4 border-t border-edge pt-3">
            <Text className="flex-1 text-sm text-muted">{label}</Text>
            <Text className="flex-1 text-right text-sm font-semibold text-ink" selectable>{value}</Text>
          </View>
        )) : <Text className="text-sm leading-5 text-muted">No readable manufacturer, model, or firmware details were shared.</Text>}
      </View>
      <View className="gap-2 rounded-[24px] border border-edge bg-panel p-4">
        <View className="flex-row items-center gap-2"><Signal color={colors.accent} size={21} /><SectionTitle>Connection</SectionTitle></View>
        <Text className="text-sm text-muted">{signal === null ? 'Signal unavailable' : 'Signal · ' + signal + ' dBm'}</Text>
        <Text className="text-xs text-muted">{services.length} Bluetooth LE services</Text>
      </View>
      <Action label="Disconnect from Midyo" icon={Unplug} onPress={() => void disconnect()} secondary />
    </View>
  );
}
