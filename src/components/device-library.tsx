import { router, useFocusEffect } from 'expo-router';
import { AppState, Image, Pressable, Text, View } from 'react-native';
import { useCallback, useState } from 'react';
import { Bluetooth, ChevronRight, Plus, Settings2 } from 'lucide-react-native';
import { nativeAudio, type PairedDevice } from '@/audio/native-audio';
import { useExperience } from '@/hooks/use-experience';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';
import { Action, colors, Kicker, Notice } from '@/components/ui';

export function DeviceLibrary() {
  const { data, id } = useExperience();
  const { connecting, connection, connect, issue } = useBluetooth();
  const { audio, openBluetoothSettings } = useListening();
  const [paired, setPaired] = useState<PairedDevice[]>([]);
  useFocusEffect(useCallback(() => {
    let active = true;
    function refresh() {
      void nativeAudio?.getPairedDevices().then(devices => { if (active) setPaired(devices); }).catch(() => {});
    }
    refresh();
    const subscription = AppState.addEventListener('change', next => { if (next === 'active') refresh(); });
    return () => { active = false; subscription.remove(); };
  }, []));
  async function reconnect(bleId: string) {
    if (await connect(bleId)) router.navigate('/');
  }
  const savedIds = new Set(data.devices.flatMap(device => device.bleId ? [device.bleId] : device.id.startsWith('ble:') ? [device.id.slice(4)] : []));
  const unlisted = paired.filter(device => !savedIds.has(device.address) && !data.devices.some(saved => (saved.originalName ?? saved.name).toLowerCase() === device.name.toLowerCase()));
  return <View className="gap-4 pb-3 pt-2">
    <Kicker>YOUR AUDIO COLLECTION</Kicker>
    <Text accessibilityRole="header" className="text-[35px] font-bold tracking-[-1.5px] text-ink">Device Library</Text>
    <Text className="mb-2 text-sm leading-6 text-muted">Your saved gear, ready to pick up where you left off.</Text>
    {issue && <Notice>{issue.message}</Notice>}
    {audio?.route && !data.devices.some(device => device.id === id) && <Action label={'Use ' + audio.route.name} icon={Bluetooth} onPress={() => router.navigate('/')} />}
    {data.devices.map(device => {
      const active = device.id === id;
      const pairedMatch = paired.find(candidate => candidate.name.toLowerCase() === (device.originalName ?? device.name).toLowerCase());
      const bleId = device.bleId ?? (device.id.startsWith('ble:') ? device.id.slice(4) : pairedMatch?.ble ? pairedMatch.address : null);
      return <View key={device.id} className="gap-3 rounded-[23px] border border-edge bg-panel p-4">
        <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + device.name} onPress={() => router.push({ pathname: '/me/device', params: { id: device.id } })} className="flex-row items-center gap-3">
          <Image source={device.kind === 'earbuds' ? require('@/assets/images/left-bud.png') : require('@/assets/images/headphones.png')} style={{ width: 48, height: 61 }} resizeMode="contain" />
          <View className="min-w-0 flex-1 gap-1"><Text className="text-base font-bold text-ink">{device.name}</Text><Text className="text-xs text-muted">{device.sessions.length} connections · {Math.floor(device.seconds / 60)} min</Text></View>
          <View className="size-3 rounded-full" style={{ backgroundColor: device.color }} /><ChevronRight size={18} color={colors.muted} />
        </Pressable>
        <Action label={active ? 'Open My Device' : connecting === bleId ? 'Reconnecting…' : bleId ? 'Reconnect' : 'Connect audio'} icon={Bluetooth} secondary
          busy={connecting === bleId && bleId !== null} disabled={Boolean(connecting) || Boolean(connection && connection.device.id !== bleId && !active)}
          onPress={() => active ? router.navigate('/') : bleId ? void reconnect(bleId) : void openBluetoothSettings()} />
      </View>;
    })}
    {unlisted.length > 0 && <Text className="mt-2 text-sm font-bold text-ink">Paired with your phone</Text>}
    {unlisted.map(device => <View key={device.address} className="gap-3 rounded-2xl border border-edge bg-panel p-4">
      <Text className="font-bold text-ink">{device.name}</Text>
      <Action label={device.ble ? 'Connect' : 'Connect audio'} icon={Bluetooth} secondary disabled={Boolean(connecting || connection)} busy={connecting === device.address}
        onPress={() => device.ble ? void reconnect(device.address) : void openBluetoothSettings()} />
    </View>)}
    <Pressable accessibilityRole="button" onPress={() => router.push('/scan')} className="min-h-[120px] items-center justify-center gap-2 rounded-[23px] border border-dashed border-[#665281]">
      <Plus size={27} color={colors.accent} /><Text className="font-bold text-accent">Add a device</Text><Text className="text-xs text-muted">Find nearby earbuds and headphones</Text>
    </Pressable>
    <Action label="Bluetooth settings" icon={Settings2} secondary onPress={() => void openBluetoothSettings()} />
  </View>;
}
