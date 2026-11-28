import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { nativeAudio } from '@/audio/native-audio';
import { batteryPart, deviceName } from '@/bluetooth/telemetry';
import { dedupeLibrary, libraryBleId, normalizedName, type LibraryDevice } from '@/bluetooth/library';
import { predictBattery } from '@/audio/battery-prediction';
import { achievements, type AchievementId } from '@/audio/achievements';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';

export type { LibraryDevice } from '@/bluetooth/library';
type Experience = {
  onboarded: boolean; devices: LibraryDevice[];
  breakMinutes: number; dailyMinutes: number; wellness: boolean;
  logs: { time: number; message: string }[];
  earned: Partial<Record<AchievementId, number>>;
  triedProfiles: string[];
  customizedGoal: boolean;
};
const initial: Experience = {
  onboarded: false, devices: [], breakMinutes: 60, dailyMinutes: 120, wellness: true, logs: [],
  earned: {}, triedProfiles: [], customizedGoal: false,
};
const key = 'midyo/experience-v1';

function useExperienceState() {
  const { connection, disconnect, connect, connectSaved } = useBluetooth();
  const { audio, warning, resetPreferences, preferences } = useListening();
  const [data, setData] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previous = useRef<string | null>(null);
  const reconnectAttempt = useRef<string | null>(null);
  const [streak, setStreak] = useState({ route: '', start: 0, seconds: 0 });
  const tracking = loaded && data.onboarded;
  const routeId = audio?.route?.id;
  const activeBleId = connection?.device.id;
  const connectedName = connection ? deviceName(connection.device) : undefined;
  const routeName = audio?.route?.name;
  const routeAddress = audio?.route?.address;
  const audioId = routeId ? 'audio:' + routeId : null;
  const byBle = activeBleId ? data.devices.find(device => libraryBleId(device) === activeBleId.toLowerCase()) : undefined;
  const pairedBleId = activeBleId && (!audioId || byBle?.id === audioId || activeBleId.toLowerCase() === routeAddress?.toLowerCase() ||
    (normalizedName(routeName) && normalizedName(routeName) === normalizedName(connectedName))) ? activeBleId : undefined;
  const id = audioId ?? byBle?.id ?? (activeBleId ? 'ble:' + activeBleId : null);
  const name = audio?.route?.name ?? (connection ? deviceName(connection.device) : null);
  useEffect(() => {
    if (!routeId) { reconnectAttempt.current = null; return; }
    if (connection) { reconnectAttempt.current = routeId; return; }
    if (!tracking || reconnectAttempt.current === routeId) return;
    const saved = data.devices.find(device => device.id === 'audio:' + routeId);
    reconnectAttempt.current = routeId;
    async function restore() {
      const devices = saved?.bleId ? [] : await nativeAudio?.getPairedDevices().catch(() => []) ?? [];
      const matching = devices.filter(device => device.ble && normalizedName(device.name) === normalizedName(routeName));
      const exact = devices.find(device => device.ble && device.address.toLowerCase() === routeAddress?.toLowerCase());
      const bleId = saved?.bleId ?? exact?.address ?? (matching.length === 1 ? matching[0].address : undefined);
      if (reconnectAttempt.current === routeId && bleId) await connect(bleId);
    }
    void restore();
  }, [routeId, tracking, connection, connect, data.devices, routeAddress, routeName]);
  const batteries = pairedBleId ? connection?.telemetry.batteries.filter(battery =>
    battery.level != null && batteryPart(battery.label) !== 'case') ?? [] : [];
  const battery = batteries.find(battery => !batteryPart(battery.label)) ?? batteries.find(battery =>
    batteryPart(battery.label) === 'left') ?? batteries[0];
  const level = battery?.level;
  const source = battery ? batteryPart(battery.label) ?? 'device' : undefined;
  const seconds = routeId ? audio?.deviceTotalSeconds : undefined;
  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then(value => {
      if (!mounted || !value) return;
      const saved = JSON.parse(value) as Partial<Experience>;
      const devices = (saved.devices ?? []).map(device => ({
        ...device, sessions: device.sessions.map(session => session.end ? session : { ...session, end: session.start }),
      }));
      setData({ ...initial, ...saved, devices: dedupeLibrary(devices) });
    })
      .catch(() => setError('Saved device data could not be loaded.')).finally(() => { if (mounted) setLoaded(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (loaded) void AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => setError('Device data could not be saved.'));
  }, [data, loaded]);
  useEffect(() => {
    if (!tracking) {
      previous.current = null;
      return;
    }
    if (previous.current === id) {
      if (id && pairedBleId) {
        const bleId = pairedBleId;
        const timer = setTimeout(() => setData(state => state.devices.some(device => device.id === id && device.bleId !== bleId)
          ? { ...state, devices: dedupeLibrary(state.devices.map(device => device.id === id ? { ...device, bleId } : device)) } : state), 0);
        return () => clearTimeout(timer);
      }
      return;
    }
    const old = previous.current;
    previous.current = id;
    const now = Date.now();
    setData(state => {
      let devices = state.devices.map(device => device.id === old ? {
        ...device, sessions: device.sessions.map(session => session.end ? session : { ...session, end: now }),
      } : device);
      if (id && name) {
        if (!devices.some(device => device.id === id)) devices = [...devices, { id, name, originalName: name, bleId: pairedBleId, color: '#c8b9ff', kind: 'earbuds', sessions: [], seconds: 0, samples: [] }];
        devices = devices.map(device => device.id === id ? { ...device, bleId: pairedBleId ?? device.bleId, sessions: [...device.sessions, { start: now }].slice(-100) } : device);
      }
      return { ...state, devices: dedupeLibrary(devices) };
    });
  }, [id, name, tracking, pairedBleId]);
  useEffect(() => {
    if (!tracking || !id || seconds == null) return;
    const timer = setTimeout(() => setData(state => {
      const device = state.devices.find(item => item.id === id);
      if (!device) return state;
      const last = device.samples.at(-1);
      const record = level != null && source && (!last || last.level !== level ||
        (last.source != null && last.source !== source) || seconds < last.seconds ||
        (seconds - last.seconds >= 60 && device.samples.some(sample => sample.level > level)));
      if (!record && Math.abs(seconds - device.seconds) < 15) return state;
      const samples = record ? [...device.samples, { time: Date.now(), level, source, seconds }].slice(-150) : device.samples;
      return { ...state, devices: state.devices.map(item => item === device ? { ...device, seconds, samples } : item) };
    }), 0);
    return () => clearTimeout(timer);
  }, [id, level, tracking, seconds, source]);
  useEffect(() => {
    if (!tracking || !warning) return;
    const timeout = setTimeout(() => setData(state => ({ ...state, logs: [{ time: Date.now(), message: warning }, ...state.logs].slice(0, 50) })), 0);
    return () => clearTimeout(timeout);
  }, [tracking, warning]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      if (next !== 'active') void nativeAudio?.stopTone();
    });
    return () => subscription.remove();
  }, []);
  function editDevice(deviceId: string, patch: Partial<Pick<LibraryDevice, 'name' | 'color' | 'kind'>>) {
    setData(state => ({ ...state, devices: state.devices.map(device => device.id === deviceId ? { ...device, ...patch } : device) }));
  }
  async function reset() {
    await disconnect();
    await resetPreferences();
    await nativeAudio?.resetAll();
    const keys = (await AsyncStorage.getAllKeys()).filter(value => value.startsWith('midyo/'));
    await AsyncStorage.multiRemove(keys);
    setData(initial);
  }
  const current = data.devices.find(device => device.id === id);
  const prediction = predictBattery(current?.samples ?? [], level, source);
  useEffect(() => {
    const timer = setTimeout(() => setStreak(previous => {
      if (!tracking || !routeId || !audio?.playing || seconds == null) {
        return previous.route ? { route: '', start: 0, seconds: 0 } : previous;
      }
      if (previous.route !== routeId || seconds < previous.start + previous.seconds) {
        return { route: routeId, start: seconds, seconds: 0 };
      }
      return previous.seconds === seconds - previous.start ? previous : { ...previous, seconds: seconds - previous.start };
    }), 0);
    return () => clearTimeout(timer);
  }, [tracking, routeId, audio?.playing, seconds]);
  const profile = preferences.equalizer ? preferences.profile : null;
  useEffect(() => {
    if (!tracking || !profile || profile === 'Custom') return;
    const timer = setTimeout(() => setData(state => state.triedProfiles.includes(profile)
      ? state : { ...state, triedProfiles: [...state.triedProfiles, profile] }), 0);
    return () => clearTimeout(timer);
  }, [tracking, profile]);
  const totalMinutes = Math.floor((audio?.totalSeconds ?? 0) / 60);
  const achievementProgress: Record<AchievementId, number> = {
    'first-connection': data.devices.length ? 1 : 0,
    'sound-explorer': data.triedProfiles.length,
    'on-the-move': data.logs.length ? 1 : 0,
    'battery-master': prediction ? 1 : 0,
    'focus-master': Math.floor(streak.seconds / 60),
    'mindful-listener': data.customizedGoal || data.dailyMinutes !== initial.dailyMinutes ? 1 : 0,
    'sound-curator': preferences.customProfiles.length,
    'midyo-veteran': totalMinutes,
    'first-hour': totalMinutes,
    'gear-collector': data.devices.length,
    'return-listener': data.devices.reduce((total, device) => total + device.sessions.length, 0),
    'weekly-rhythm': audio?.week.filter(day => day.seconds >= 60).length ?? 0,
  };
  const newlyEarned = achievements.filter(item => !data.earned[item.id] && achievementProgress[item.id] >= item.target)
    .map(item => item.id).join(',');
  useEffect(() => {
    if (!tracking || !newlyEarned) return;
    const at = Date.now();
    const timer = setTimeout(() => setData(state => {
      const earned = { ...state.earned };
      for (const id of newlyEarned.split(',') as AchievementId[]) earned[id] ??= at;
      return { ...state, earned };
    }), 0);
    return () => clearTimeout(timer);
  }, [tracking, newlyEarned]);
  async function clearListeningHistory() {
    await nativeAudio?.clearHistory();
    setData(state => ({ ...state, devices: state.devices.map(device => ({ ...device, seconds: 0, samples: [] })) }));
  }
  async function reconnectDevice(device: LibraryDevice) {
    const known = device.bleId ?? (device.id.startsWith('ble:') ? device.id.slice(4) : undefined);
    const paired = await nativeAudio?.getPairedDevices().catch(() => []) ?? [];
    const original = device.originalName ?? device.name;
    const matching = paired.filter(item => normalizedName(item.name) === normalizedName(original));
    const exact = device.id === audioId && paired.find(item => item.address.toLowerCase() === routeAddress?.toLowerCase());
    const bonded = exact || (matching.length === 1 ? matching[0] : undefined);
    const ids = [known, bonded?.ble ? bonded.address : undefined].filter((value): value is string => Boolean(value));
    const sameName = data.devices.filter(item => normalizedName(item.originalName ?? item.name) === normalizedName(original));
    const connected = await connectSaved(device.id, ids, sameName.length === 1 ? [original] : [], bleId => {
      setData(state => ({
        ...state,
        devices: dedupeLibrary(state.devices.map(item => item.id === device.id ? { ...item, bleId } : item)),
      }));
    });
    return Boolean(connected);
  }
  return { data, loaded, error, id, current, level, prediction, editDevice, reset, clearListeningHistory, achievementProgress, reconnectDevice,
    change: (patch: Partial<Experience>) => setData(state => ({
      ...state, ...patch, customizedGoal: state.customizedGoal || (patch.dailyMinutes != null && patch.dailyMinutes !== state.dailyMinutes),
    })) };
}
const Context = createContext<ReturnType<typeof useExperienceState> | null>(null);
export function ExperienceProvider({ children }: PropsWithChildren) {
  return <Context.Provider value={useExperienceState()}>{children}</Context.Provider>;
}
export function useExperience() {
  const state = useContext(Context);
  if (!state) throw new Error('ExperienceProvider is required');
  return state;
}
