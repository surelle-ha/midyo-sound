import { router } from 'expo-router';
import { AudioLines, Bluetooth, ScanLine, Settings2, Volume2 } from 'lucide-react-native';
import { useState } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import { State } from 'react-native-ble-plx';

import { detectDeviceKind } from '@/bluetooth/device-kind';
import { deviceName } from '@/bluetooth/telemetry';
import { DeviceSheet } from '@/components/device-sheet';
import { Insights } from '@/components/insights';
import { Wellness } from '@/components/wellness';
import { useExperience } from '@/hooks/use-experience';
import { DeviceDashboard } from '@/components/device-dashboard';
import { DeviceVisual } from '@/components/device-visual';
import { Equalizer } from '@/components/equalizer';
import { Action, colors, Notice, Page } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';

export default function MyDeviceScreen() {
  const { connection, connectionMessage, state } = useBluetooth();
  const { audio, appearance, warning, feedback, showMediaVolume, openBluetoothSettings } = useListening();
  const { current } = useExperience();
  const [sheet, setSheet] = useState(false);
  const [mode, setMode] = useState(0);
  const [opacity] = useState(() => new Animated.Value(1));
  const sections = ['Midyo Sound', 'Midyo Insights', 'Midyo Wellness'];
  function changeMode(next: number) {
    const selected = Math.max(0, Math.min(2, next));
    Animated.timing(opacity, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setMode(selected);
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  }
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 40 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 2,
    onPanResponderRelease: (_, gesture) => { if (Math.abs(gesture.dx) > 60) changeMode(mode + (gesture.dx < 0 ? 1 : -1)); },
  });
  const route = audio?.route;
  if (!connection && !route) return <Page><Text className="mt-10 text-[35px] font-bold text-ink">My Device</Text><Text className="my-6 text-base leading-7 text-muted">Connect your earbuds or headphones to see live battery, sound controls, and listening insights.</Text><Action label="Connect a device" icon={ScanLine} onPress={() => router.navigate('/discover')} /></Page>;
  const name = connection ? deviceName(connection.device) : route?.name;
  const detectedKind = detectDeviceKind(connection?.telemetry, name, connection?.device.name ?? undefined);
  const kind = appearance === 'auto' ? detectedKind ?? 'earbuds' : appearance;
  const ready = state === State.PoweredOn || Boolean(route);
  const bluetoothLabel = ready ? 'Bluetooth on' : state === State.PoweredOff ? 'Bluetooth off' : 'Bluetooth';

  return (
    <Page gestureHandlers={swipe.panHandlers}>
      <View className="mb-5 flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row items-center gap-2.5">
          <View className="size-9 items-center justify-center rounded-xl bg-accent">
            <AudioLines size={22} color="#201637" strokeWidth={2.3} />
          </View>
          <Text className="text-[26px] font-black tracking-[-1.4px] text-ink">midyo</Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-full border border-edge bg-panel px-3 py-1.5">
          <Bluetooth color={ready ? colors.mint : colors.accent} size={13} />
          <Text className="text-xs font-semibold text-muted">{bluetoothLabel}</Text>
        </View>
      </View>

      <Text accessibilityRole="header" className="text-[37px] font-bold leading-[43px] tracking-[-1.7px] text-ink">My Device</Text>
      <Text className="mb-4 mt-1 text-[15px] leading-6 text-muted">Battery, sound, and listening time.</Text>

      <View className="gap-3">
        {connectionMessage && <Notice>{connectionMessage}</Notice>}
        {warning && <Notice>{warning}</Notice>}
        {feedback && <Notice>{feedback}</Notice>}
        <DeviceVisual glow={current?.color}
          name={current?.name || name || (kind === 'earbuds' ? 'Wireless earbuds' : 'Wireless headphones')}
          kind={kind}
          batteries={connection?.telemetry.batteries ?? []}
          connection={Boolean(connection)}
          routed={Boolean(route)}
          onChangeType={() => setSheet(true)}
        />
        {!connection && (
          <Action label={route ? 'Look for battery data' : 'Find a device'} icon={ScanLine} onPress={() => router.navigate('/discover')} />
        )}
        {(audio?.mediaActive || audio?.mediaMuted) && (
          <View className="gap-2">
            {audio.mediaMuted && (
              <>
                <Notice>Android media volume is muted.</Notice>
                <Action label="Show media volume" icon={Volume2} secondary onPress={() => void showMediaVolume()} />
              </>
            )}
            {audio.mediaActive && !route && (
              <>
                <Notice>Android reports no Bluetooth media output. Select your earphones in the media output picker.</Notice>
                <Action label="Bluetooth settings" icon={Settings2} secondary onPress={() => void openBluetoothSettings()} />
              </>
            )}
          </View>
        )}
        {route && connection && route.name.toLowerCase() !== name?.toLowerCase() && (
          <View className="flex-row items-center gap-2 rounded-2xl border border-edge bg-panel p-3">
            <Settings2 color={colors.accent} size={17} />
            <Text className="flex-1 text-sm text-muted">Android media output · {route.name}</Text>
          </View>
        )}
        <DeviceSheet visible={sheet} close={() => setSheet(false)} />
        <View {...swipe.panHandlers} className="gap-3">
          <View className="flex-row gap-2">{sections.map((section, index) => <Pressable key={section} accessibilityRole="button" accessibilityState={{ selected: mode === index }} onPress={() => changeMode(index)} className="flex-1 items-center py-3"><Text className={mode === index ? 'text-xs font-bold text-accent' : 'text-xs text-muted'}>{section.replace('Midyo ', '')}</Text></Pressable>)}</View>
          <Animated.View style={{ opacity }} className="gap-3">
            <Text className="text-[25px] font-bold text-ink">{sections[mode]}</Text>
            {mode === 0 && <><Equalizer /><DeviceDashboard /></>}
            {mode === 1 && <Insights />}
            {mode === 2 && <Wellness />}
          </Animated.View>
        </View>
      </View>
    </Page>
  );
}
