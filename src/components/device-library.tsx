import { router, useFocusEffect } from 'expo-router';
import { AppState, Image, Pressable, Text, View } from 'react-native';
import { useCallback, useState } from 'react';
import { Bluetooth, ChevronRight, Plus, Settings2 } from 'lucide-react-native';
import { nativeAudio, type PairedDevice } from '@/audio/native-audio';
import { useExperience } from '@/hooks/use-experience';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';
import { Action, colors, Kicker, Notice } from '@/components/ui';
import { BottomSheet } from '@/components/bottom-sheet';
import { libraryBleId, normalizedName } from '@/bluetooth/library';

export function DeviceLibrary() {
  const { data, id, reconnectDevice } = useExperience();
  const { connecting, connection, connect, issue } = useBluetooth();
  const { audio, openBluetoothSettings } = useListening();
  const [paired, setPaired] = useState<PairedDevice[]>([]);
  const [selected, select] = useState<PairedDevice | null>(null);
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
    if (await connect(bleId)) {
      select(null);
      router.navigate('/');
    }
  }
  const savedIds = new Set(data.devices.map(libraryBleId));
  const uniquePaired = [...new Map(paired.map(device => [device.address.toLowerCase(), device])).values()];
  const outputName = normalizedName(audio?.route?.name);
  const outputAddress = audio?.route?.address?.toLowerCase();
  const outputNames = outputName ? data.devices.filter(device => normalizedName(device.originalName) === outputName) : [];
  const outputId = id && data.devices.some(device => device.id === id) ? id :
    data.devices.find(device => outputAddress && libraryBleId(device) === outputAddress)?.id ??
    (outputNames.length === 1 ? outputNames[0].id : null);
  const unlisted = uniquePaired.filter(device => {
    if (savedIds.has(device.address.toLowerCase())) return false;
    const name = normalizedName(device.name);
    return !name || uniquePaired.filter(candidate => normalizedName(candidate.name) === name).length !== 1 ||
      !data.devices.some(saved => !libraryBleId(saved) && normalizedName(saved.originalName) === name);
  });
  return <View className="gap-4 pb-3 pt-2">
    <Kicker>YOUR AUDIO COLLECTION</Kicker>
    <Text accessibilityRole="header" className="text-[35px] font-bold tracking-[-1.5px] text-ink">Device Library</Text>
    <Text className="mb-2 text-sm leading-6 text-muted">Your saved gear, ready to pick up where you left off.</Text>
    {issue && <Notice>{issue.message}</Notice>}
    {audio?.route && !outputId && <Action label={'Use ' + audio.route.name} icon={Bluetooth} onPress={() => router.navigate('/')} />}
    {data.devices.map(device => {
      const active = device.id === outputId;
      const matching = uniquePaired.filter(candidate => normalizedName(candidate.name) === normalizedName(device.originalName));
      const pairedMatch = matching.length === 1 ? matching[0] : undefined;
      const canTryBle = Boolean(libraryBleId(device) || pairedMatch?.ble || !pairedMatch);
      const reconnecting = connecting === device.id;
      return <View key={device.id} className="gap-3 rounded-[23px] border border-edge bg-panel p-4">
        <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + device.name} onPress={() => router.push({ pathname: '/me/device', params: { id: device.id } })} className="flex-row items-center gap-3">
          <Image source={device.kind === 'earbuds' ? require('@/assets/images/left-bud.png') : require('@/assets/images/headphones.png')} style={{ width: 48, height: 61 }} resizeMode="contain" />
          <View className="min-w-0 flex-1 gap-1"><Text className="text-base font-bold text-ink">{device.name}</Text><Text className="text-xs text-muted">{device.sessions.length} connections · {Math.floor(device.seconds / 60)} min</Text></View>
          <View className="size-3 rounded-full" style={{ backgroundColor: device.color }} /><ChevronRight size={18} color={colors.muted} />
        </Pressable>
        <Action label={active ? 'Open My Device' : reconnecting ? 'Reconnecting…' : canTryBle ? 'Reconnect' : 'Connect in Bluetooth settings'} icon={Bluetooth} secondary
          busy={reconnecting} disabled={!active && (Boolean(connecting) || Boolean(connection && canTryBle))}
          onPress={async () => {
            if (active) router.navigate('/');
            else if (!canTryBle) await openBluetoothSettings();
            else if (await reconnectDevice(device)) router.navigate('/');
          }} />
      </View>;
    })}
    {unlisted.length > 0 && <Text className="mt-2 text-sm font-bold text-ink">Paired with your phone</Text>}
    {unlisted.length > 0 && <View className="overflow-hidden rounded-2xl border border-edge bg-panel">
      {unlisted.map((device, index) => <Pressable key={device.address} accessibilityRole="button"
        className={index ? 'min-h-12 flex-row items-center gap-3 border-t border-edge px-3' : 'min-h-12 flex-row items-center gap-3 px-3'}
        onPress={() => select(device)}>
        <Bluetooth size={16} color={colors.accent} />
        <Text className="flex-1 text-sm font-semibold text-ink" numberOfLines={1}>{device.name}</Text>
        <ChevronRight size={16} color={colors.muted} />
      </Pressable>)}
    </View>}
    <BottomSheet visible={selected !== null} title={selected?.name ?? 'Paired device'} close={() => select(null)}
      busy={Boolean(selected && connecting === selected.address)}>
      {selected && <>
        <Text className="text-sm leading-5 text-muted">{selected.ble
          ? 'Connect directly for battery data, or use Android Bluetooth settings to route audio.'
          : 'Connect this device from Android Bluetooth settings.'}</Text>
        {issue && <Notice>{issue.message}</Notice>}
        {selected.ble && <Action label="Connect Bluetooth LE" icon={Bluetooth} disabled={Boolean(connecting || connection)}
          busy={connecting === selected.address} onPress={() => void reconnect(selected.address)} />}
        <Action label="Open Bluetooth settings" icon={Settings2} secondary={selected.ble}
          onPress={() => { select(null); void openBluetoothSettings(); }} />
      </>}
    </BottomSheet>
    <Pressable accessibilityRole="button" onPress={() => router.push('/scan')} className="min-h-[120px] items-center justify-center gap-2 rounded-[23px] border border-dashed border-[#665281]">
      <Plus size={27} color={colors.accent} /><Text className="font-bold text-accent">Add a device</Text><Text className="text-xs text-muted">Find nearby earbuds and headphones</Text>
    </Pressable>
    <Action label="Bluetooth settings" icon={Settings2} secondary onPress={() => void openBluetoothSettings()} />
  </View>;
}
