import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import { useExperience } from '@/hooks/use-experience';
import { SectionTitle } from '@/components/ui';
export function DeviceLibrary() {
  const { data } = useExperience();
  return <View className="my-5 gap-3"><SectionTitle>Device library</SectionTitle>
    {!data.devices.length && <Text className="text-sm text-muted">Your connected audio devices will appear here.</Text>}
    {data.devices.map(device => <Pressable key={device.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/me/device', params: { id: device.id } })} className="flex-row items-center gap-3 rounded-2xl border border-edge bg-panel p-4">
      <Image source={device.kind === "earbuds" ? require("@/assets/images/left-bud.png") : require("@/assets/images/headphones.png")} style={{ width: 45, height: 50 }} resizeMode="contain" /><View className="size-4 rounded-full" style={{ backgroundColor: device.color }} />
      <View className="flex-1"><Text className="font-bold text-ink">{device.name}</Text><Text className="mt-1 text-xs text-muted">{device.sessions.length} connections · {Math.floor(device.seconds / 60)} min</Text></View>
    </Pressable>)}
  </View>;
}
