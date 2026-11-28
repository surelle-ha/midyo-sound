import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { Check, Headphones } from 'lucide-react-native';
import { Action } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';
import { useExperience } from '@/hooks/use-experience';

export function DeviceSheet({ visible, close }: { visible: boolean; close: () => void }) {
  const { appearance, changeAppearance } = useListening();
  const { id, editDevice } = useExperience();
  const [offset] = useState(() => new Animated.Value(420));
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) return;
    offset.setValue(420);
    opacity.setValue(0);
    const animation = Animated.parallel([
      Animated.timing(offset, { toValue: 0, duration: 250, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [visible, offset, opacity]);

  return <Modal transparent visible={visible} animationType="none" onRequestClose={close} statusBarTranslucent>
    <View className="flex-1 justify-end">
      <Animated.View className="absolute inset-0 bg-black/60" style={{ opacity }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close device type" className="flex-1" onPress={close} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateY: offset }] }} className="gap-3 rounded-t-[28px] bg-panel px-6 pb-12 pt-6">
        <Text className="mb-2 text-xl font-bold text-ink">Device type</Text>
        {(['auto', 'earbuds', 'headphones'] as const).map(value => <Action key={value} secondary label={value === 'auto' ? 'Automatic' : value === 'earbuds' ? 'Earbuds' : 'Headphones'} icon={appearance === value ? Check : Headphones} onPress={() => {
          changeAppearance(value); if (id && value !== 'auto') editDevice(id, { kind: value }); close();
        }} />)}
      </Animated.View>
    </View>
  </Modal>;
}
