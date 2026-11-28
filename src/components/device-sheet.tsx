import { Modal, Pressable, Text, View } from 'react-native';
import { Check, Headphones } from 'lucide-react-native';
import { Action } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';
import { useExperience } from '@/hooks/use-experience';

export function DeviceSheet({ visible, close }: { visible: boolean; close: () => void }) {
  const { appearance, changeAppearance } = useListening();
  const { id, editDevice } = useExperience();
  return <Modal transparent visible={visible} animationType="slide" onRequestClose={close}>
    <View className="flex-1 justify-end bg-black/60">
      <Pressable accessibilityLabel="Close device type" className="flex-1" onPress={close} />
      <View className="gap-3 rounded-t-[28px] bg-panel px-6 pb-12 pt-6">
        <Text className="mb-2 text-xl font-bold text-ink">Device type</Text>
        {(['auto', 'earbuds', 'headphones'] as const).map(value => <Action key={value} secondary label={value === 'auto' ? 'Automatic' : value === 'earbuds' ? 'Earbuds' : 'Headphones'} icon={appearance === value ? Check : Headphones} onPress={() => {
          changeAppearance(value); if (id && value !== 'auto') editDevice(id, { kind: value }); close();
        }} />)}
      </View>
    </View>
  </Modal>;
}
