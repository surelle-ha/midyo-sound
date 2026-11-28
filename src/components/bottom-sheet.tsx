import { useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function BottomSheet({ visible, close, title, children, busy }: PropsWithChildren<{
  visible: boolean; close: () => void; title: string; busy?: boolean;
}>) {
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    const enter = Animated.timing(progress, { toValue: 1, duration: 230, useNativeDriver: true });
    enter.start();
    return () => enter.stop();
  }, [progress, visible]);

  function dismiss() {
    if (!busy) close();
  }

  return <Modal transparent visible={visible} animationType="none" onRequestClose={dismiss} statusBarTranslucent>
    <View className="flex-1 justify-end">
      <Animated.View className="absolute inset-0 bg-black/60" style={{ opacity: progress }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close drawer" disabled={busy}
          className="flex-1" onPress={dismiss} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal className="rounded-t-[28px] bg-panel px-5 pt-3"
        style={{ maxHeight: height * 0.78, paddingBottom: Math.max(bottom, 18), transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) },
        ] }}>
        <View className="mb-4 h-1 w-9 self-center rounded-full bg-edge" />
        <Text accessibilityRole="header" className="mb-4 text-xl font-bold text-ink">{title}</Text>
        <ScrollView bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>;
}
