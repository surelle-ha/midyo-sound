import { useLocalSearchParams } from 'expo-router';
import { Text, TextInput, View, Pressable } from 'react-native';
import { MePage } from '@/components/me-ui';
import { useExperience } from '@/hooks/use-experience';
import { colors } from '@/components/ui';
export default function LibraryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, editDevice } = useExperience();
  const device = data.devices.find(device => device.id === id);
  return <MePage title="Device identity">
    {device ? <>
      <TextInput accessibilityLabel="Custom device name" value={device.name} maxLength={40} onChangeText={name => editDevice(id, { name })} className="min-h-14 rounded-2xl bg-panel px-4 text-ink" placeholderTextColor={colors.muted} />
      <Text className="text-sm font-bold text-ink">Device color</Text>
      <View className="flex-row gap-4">{['#c8b9ff', '#9de7c3', '#ffbbaf', '#87c9ff', '#ffd580'].map(color => <Pressable key={color} accessibilityLabel={'Choose ' + color} accessibilityRole="button" onPress={() => editDevice(id, { color })} className="size-11 rounded-full" style={{ backgroundColor: color, borderWidth: device.color === color ? 3 : 0, borderColor: 'white' }} />)}</View>
      <Text className="mt-3 text-lg font-bold text-ink">Connection history</Text>
      <Text className="text-sm text-muted">{Math.floor(device.seconds / 60)} minutes of recorded listening</Text>
      {[...device.sessions].reverse().map(session => <View key={session.start} className="rounded-2xl bg-panel p-4">
        <Text className="text-sm text-ink">{new Date(session.start).toLocaleString()}</Text>
        <Text className="mt-1 text-xs text-muted">{session.end ? 'Ended ' + new Date(session.end).toLocaleTimeString() : 'Connected during this session'}</Text>
      </View>)}
    </> : <Text className="text-muted">Device unavailable.</Text>}
  </MePage>;
}
