import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, Activity, Bluetooth, ChevronRight, Headphones, Radar, ScanLine, Settings2, Square } from 'lucide-react-native';
import { useCallback } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';

import { deviceName } from '@/bluetooth/telemetry';
import { Action, colors, IconTile, Kicker, Notice, Page, SectionTitle } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';

export default function DiscoverScreen() {
  const { available, issue, devices, scanning, hasScanned, connecting, connection, startScan, stopScan, connect } = useBluetooth();
  const { audio, openBluetoothSettings } = useListening();
  useFocusEffect(useCallback(() => stopScan, [stopScan]));

  return (
    <Page>
      <Action label="Back to library" icon={ArrowLeft} secondary onPress={() => router.back()} /><View className="gap-2 pb-5 pt-2">
        <Kicker>BLUETOOTH LE</Kicker>
        <Text accessibilityRole="header" className="text-[37px] font-bold leading-[43px] tracking-[-1.7px] text-ink">Discover</Text>
        <Text className="text-[15px] leading-6 text-muted">Put your earbuds or headphones in pairing mode to make them visible.</Text>
      </View>

      <View className="gap-4 rounded-[27px] border border-[#43364f] bg-[#221b31] p-4">
        <View className="h-[148px] items-center justify-center" accessible={false}>
          <View className="absolute size-[146px] rounded-full border border-[#413253]" />
          <View className="absolute size-[111px] rounded-full border border-[#594473]" />
          <View className="size-[73px] items-center justify-center rounded-full border border-[#7f61a5] bg-[#3b2a53]">
            {scanning ? <ActivityIndicator color={colors.accent} size="small" /> : <Radar color={colors.accent} size={32} strokeWidth={1.5} />}
          </View>
        </View>
        <View className="gap-1">
          <Text accessibilityLiveRegion="polite" className="text-center text-[20px] font-bold text-ink">
            {scanning ? 'Looking for devices…' : 'Nearby discovery'}
          </Text>
          <Text className="text-center text-sm leading-5 text-muted">
            {available ? 'Keep your earphones close while you scan.' : 'Use the Android or iOS app to scan for devices.'}
          </Text>
        </View>
        <Action
          label={scanning ? 'Stop scan' : hasScanned ? 'Scan again' : 'Start scan'}
          icon={scanning ? Square : ScanLine}
          onPress={scanning ? stopScan : () => void startScan()}
          disabled={!available || connecting !== null}
        />
      </View>

      {issue && (
        <View className="mt-3 gap-2">
          <Notice>{issue.message}</Notice>
          {issue.settings && (issue.settings === 'app' || Platform.OS === 'android') && (
            <Action
              label={issue.settings === 'bluetooth' ? 'Bluetooth settings' : 'App settings'}
              icon={Settings2}
              secondary
              onPress={() => {
                const settings = issue.settings === 'bluetooth'
                  ? Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS')
                  : Linking.openSettings();
                void settings.catch(() => {});
              }}
            />
          )}
        </View>
      )}

      {Platform.OS === 'android' && (
        <View className="mt-4 gap-2">
          {audio?.route && <Text className="text-sm text-muted">Current audio output · {audio.route.name}</Text>}
          <Action label="Pair for audio in Settings" icon={Settings2} secondary onPress={() => void openBluetoothSettings()} />
        </View>
      )}
      <View className="mb-3 mt-6 flex-row items-center justify-between gap-2">
        <SectionTitle>Nearby devices</SectionTitle>
        <Text className="text-xs font-semibold text-muted">{devices.length} found</Text>
      </View>
      {connection && (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/')} className="mb-2 min-h-12 flex-row items-center gap-2.5 rounded-2xl border border-edge bg-panel p-3">
          <Bluetooth color={colors.mint} size={20} />
          <Text className="flex-1 text-sm text-ink">View {deviceName(connection.device)} or disconnect to switch devices.</Text>
          <ChevronRight size={18} color={colors.muted} />
        </Pressable>
      )}

      {devices.length === 0 ? (
        <View className="flex-row items-center gap-3 rounded-2xl border border-edge bg-panel p-3.5">
          <IconTile icon={Activity} />
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-sm font-bold text-ink">{scanning ? 'Listening for devices' : hasScanned ? 'No nearby devices found' : 'No scan results yet'}</Text>
            <Text className="text-xs leading-5 text-muted">{hasScanned ? 'Open the case or enable pairing mode and scan again.' : 'Discovered Bluetooth LE devices will appear here.'}</Text>
          </View>
        </View>
      ) : (
        <View className="gap-2">
          {devices.map((device) => {
            const isConnected = connection?.device.id === device.id;
            const isConnecting = connecting === device.id;
            const blocked = Boolean(connection && !isConnected) || connecting !== null;
            return (
              <Pressable
                key={device.id}
                accessibilityRole="button"
                accessibilityState={{ disabled: blocked, busy: isConnecting }}
                disabled={blocked}
                onPress={async () => {
                  if (isConnected || await connect(device)) router.navigate('/');
                }}
                className="min-h-16 flex-row items-center gap-3 rounded-2xl border border-edge bg-panel p-3"
                style={({ pressed }) => pressed ? { opacity: 0.75 } : undefined}
              >
                <IconTile icon={Headphones} />
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="text-sm font-bold text-ink">{deviceName(device)}</Text>
                  <Text className="text-xs text-muted">{isConnected ? 'Connected' : isConnecting ? 'Connecting…' : device.rssi === null ? 'Bluetooth LE' : device.rssi + ' dBm'}</Text>
                  {deviceName(device) === 'Unnamed device' && <Text className="text-xs text-muted">{device.id.slice(-8)}</Text>}
                </View>
                {isConnecting ? <ActivityIndicator color={colors.accent} /> : <ChevronRight size={18} color={colors.muted} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </Page>
  );
}
