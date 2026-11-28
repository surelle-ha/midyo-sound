import '../global.css';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ExperienceProvider } from '@/hooks/use-experience';
import { Onboarding } from '@/components/onboarding';
import { colors } from '@/components/ui';
import { BluetoothProvider } from '@/hooks/use-bluetooth';
import { ListeningProvider } from '@/hooks/use-listening';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.canvas, card: colors.canvas, border: colors.edge, primary: colors.accent, text: colors.ink },
};

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <BluetoothProvider>
        <ListeningProvider>
          <ExperienceProvider><Onboarding /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} /></ExperienceProvider>
        </ListeningProvider>
      </BluetoothProvider>
    </ThemeProvider>
  );
}
