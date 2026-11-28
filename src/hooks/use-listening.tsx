import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pedometer } from 'expo-sensors';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { nativeAudio, type AudioStatus } from '@/audio/native-audio';
import { defaults, profiles, type Appearance, type Preferences } from '@/audio/preferences';
import { batteryPart, deviceName } from '@/bluetooth/telemetry';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useMotionReminder } from '@/hooks/use-motion-reminder';

const storageKey = 'midyo/listening-v1';

function useListeningState() {
  const { connection, disconnect } = useBluetooth();
  const [preferences, setPreferences] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [audio, setAudio] = useState<AudioStatus | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(storageKey).then((value) => {
      if (value && mounted) setPreferences({ ...defaults, ...JSON.parse(value) });
    }).catch(() => {}).finally(() => {
      if (mounted) setReady(true);
    });
    const subscription = nativeAudio?.addListener('onAudioStatus', setAudio);
    void nativeAudio?.getStatus().then((status) => { if (mounted) setAudio(status); }).catch(() => {});
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  const { equalizer, gains, history, notifications } = preferences;
  useEffect(() => {
    if (!ready) return;
    void AsyncStorage.setItem(storageKey, JSON.stringify(preferences)).catch(() => {
      setFeedback('Midyo could not save your settings.');
    });
  }, [ready, preferences]);

  useEffect(() => {
    if (!ready) return;
    void nativeAudio?.configure(equalizer, gains, history).catch(() => {
      setFeedback('The Android audio service could not apply these settings.');
    });
  }, [ready, equalizer, gains, history]);

  const previousOutput = useRef<string | null>(null);
  useEffect(() => {
    const next = audio?.route?.name ?? null;
    const previous = previousOutput.current;
    previousOutput.current = next;
    if (previous && !next && connection && deviceName(connection.device).toLowerCase() === previous.toLowerCase()) void disconnect();
  }, [audio?.route?.name, connection, disconnect]);

  const canRemind = ready && preferences.motion && (audio?.playing === true || (!nativeAudio && Boolean(connection)));
  const motion = useMotionReminder(canRemind);
  const warning = motion ? (motion === 'running' ? 'Running pace detected' : 'Walking pace detected') + '. Stay aware of your surroundings.' : null;
  const name = connection ? deviceName(connection.device) : null;
  const audioRoute = audio?.route;
  const deviceKey = audioRoute && (!name || name.toLowerCase() === audioRoute.name.toLowerCase())
    ? 'audio:' + audioRoute.id
    : connection ? 'ble:' + connection.device.id : null;
  const appearance = (deviceKey ? preferences.deviceAppearances[deviceKey] : undefined) ?? preferences.appearance;
  const levels = connection?.telemetry.batteries.flatMap(({ label, level }) => {
    if (level === null) return [];
    const part = batteryPart(label);
    const display = part ? part[0].toUpperCase() + part.slice(1) : label ?? 'Battery';
    return [display + ' ' + level + '%'];
  }).join(' · ') || null;

  useEffect(() => {
    if (!ready) return;
    void nativeAudio?.updateDevice(notifications, name, levels, warning).catch(() => {
      setFeedback('Midyo could not update the listening notification.');
    });
  }, [ready, notifications, name, levels, warning]);

  async function resetPreferences() {
    await nativeAudio?.configure(false, [...defaults.gains], false);
    setPreferences(defaults);
    setFeedback(null);
  }

  function change(patch: Partial<Preferences>) {
    setPreferences((previous) => ({ ...previous, ...patch }));
  }

  async function changeNotifications(enabled: boolean) {
    setFeedback(null);
    if (enabled && Platform.OS === 'android' && Number(Platform.Version) >= 31) {
      const bluetooth = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT).catch(() => null);
      if (bluetooth !== PermissionsAndroid.RESULTS.GRANTED) {
        setFeedback('Allow Nearby devices access to show Bluetooth listening status.');
        return;
      }
    }
    if (enabled && Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => null);
      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        setFeedback('Allow notifications in app settings to see live listening status.');
        return;
      }
    }
    change({ notifications: enabled });
  }

  async function changeMotion(enabled: boolean) {
    setFeedback(null);
    if (enabled) {
      if (!await Pedometer.isAvailableAsync().catch(() => false)) {
        setFeedback('A step sensor is unavailable on this device.');
        return;
      }
      const permission = await Pedometer.requestPermissionsAsync().catch(() => null);
      if (!permission?.granted) {
        setFeedback('Allow motion access in app settings to enable walking and running reminders.');
        return;
      }
    }
    change({ motion: enabled });
  }

  function changeAppearance(next: Appearance) {
    setPreferences((previous) => deviceKey
      ? { ...previous, deviceAppearances: { ...previous.deviceAppearances, [deviceKey]: next } }
      : { ...previous, appearance: next });
  }

  function saveProfile(input: string) {
    const name = input.trim();
    const key = name.toLocaleLowerCase();
    if (!name) return 'Enter a name for the profile.';
    if (key === 'custom' || [...profiles, ...preferences.customProfiles].some((profile) => profile.name.toLocaleLowerCase() === key)) {
      return 'Choose a name you haven’t used.';
    }
    setPreferences((previous) => ({
      ...previous,
      profile: name,
      customProfiles: [...previous.customProfiles, { name, gains: [...previous.gains] }],
    }));
    return null;
  }

  function deleteProfile(name: string) {
    setPreferences((previous) => {
      const customProfiles = previous.customProfiles.filter((profile) => profile.name !== name);
      if (customProfiles.length === previous.customProfiles.length) return previous;
      return {
        ...previous,
        customProfiles,
        ...(previous.profile === name ? { profile: 'Flat', gains: [...profiles[0].gains] } : {}),
      };
    });
  }

  function updateBand(index: number, gain: number) {
    setPreferences((previous) => {
      const gains = previous.gains.map((value, band) => band === index ? gain : value);
      if (previous.customProfiles.some(({ name }) => name === previous.profile)) {
        return {
          ...previous,
          gains,
          customProfiles: previous.customProfiles.map((profile) => profile.name === previous.profile ? { ...profile, gains } : profile),
        };
      }
      return { ...previous, profile: 'Custom', gains };
    });
  }

  async function openBluetoothSettings() {
    if (Platform.OS === 'android') {
      await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch(() => setFeedback('Open Bluetooth settings from Android Settings.'));
    }
  }

  return {
    audio, ready, preferences, warning, feedback, change, changeNotifications, changeMotion, openBluetoothSettings,
    resetPreferences, appearance, changeAppearance, deviceLabel: name ?? audioRoute?.name, saveProfile, deleteProfile, updateBand,
    supported: nativeAudio !== null,
    showMediaVolume: () => nativeAudio?.showMediaVolume(),
    clearHistory: () => nativeAudio?.clearHistory(),
  };
}

const Context = createContext<ReturnType<typeof useListeningState> | null>(null);

export function ListeningProvider({ children }: PropsWithChildren) {
  const state = useListeningState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useListening() {
  const state = useContext(Context);
  if (!state) throw new Error('ListeningProvider is required');
  return state;
}
