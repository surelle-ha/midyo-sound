import { router } from 'expo-router';
import { Bluetooth, Plus, Settings2 } from 'lucide-react-native';
import { Image, Text, View } from 'react-native';
import { State } from 'react-native-ble-plx';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Action, colors, Kicker, Page } from '@/components/ui';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';
import { UpgradeButton } from '@/components/upgrade-button';

export function DisconnectedDevice() {
  const { state } = useBluetooth();
  const { audio, openBluetoothSettings } = useListening();
  const off = audio?.bluetoothEnabled === false || state === State.PoweredOff;
  return <Page>
    <View className="flex-row flex-wrap items-center justify-between gap-2">
      <Text accessibilityRole="header" className="text-[35px] font-bold tracking-[-1.5px] text-ink">My Device</Text>
      <UpgradeButton />
    </View>
    <View className="relative my-5 h-[250px] items-center justify-center">
      <View className="absolute inset-0" accessible={false}>
        <Svg width="100%" height="100%" viewBox="0 0 360 250">
          <Defs><RadialGradient id="idle-glow"><Stop offset="0" stopColor="#7852b9" stopOpacity={0.45}/><Stop offset="1" stopColor="#111017" stopOpacity={0}/></RadialGradient></Defs>
          <Rect width={360} height={250} fill="url(#idle-glow)" />
          {[73, 101, 124].map(r => <Circle key={r} cx={180} cy={125} r={r} fill="none" stroke="#453651" strokeDasharray="3 8" />)}
        </Svg>
      </View>
      <Image accessible={false} source={require('@/assets/images/midyo-earbuds.png')} resizeMode="contain" style={{ width: '100%', height: 235, opacity: 0.8 }} />
      <View className="absolute bottom-0 size-12 items-center justify-center rounded-2xl border border-edge bg-panel"><Bluetooth size={24} color={colors.accent}/></View>
    </View>
    <View className="items-center gap-3 pb-6">
      <Kicker>{off ? 'BLUETOOTH IS OFF' : 'READY WHEN YOU ARE'}</Kicker>
      <Text className="text-center text-[28px] font-bold tracking-[-0.8px] text-ink">{off ? 'Let’s reconnect.' : 'Your sound starts here.'}</Text>
      <Text className="text-center text-sm leading-6 text-muted">{off ? 'Turn Bluetooth on to bring your devices back.' : 'Open your earbud case or turn on your headphones. Your saved devices are one tap away.'}</Text>
    </View>
    <View className="gap-3"><Action label="Open device library" icon={Plus} onPress={() => router.navigate('/discover')}/>
    <Action label="Bluetooth settings" secondary icon={Settings2} onPress={() => void openBluetoothSettings()}/></View>
  </Page>;
}
