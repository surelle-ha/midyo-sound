import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { nativeAudio } from '@/audio/native-audio';
import { deviceName } from '@/bluetooth/telemetry';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { useListening } from '@/hooks/use-listening';

export type LibraryDevice = {
  id: string; bleId?: string; originalName?: string; name: string; color: string; kind: 'earbuds' | 'headphones';
  sessions: { start: number; end?: number }[]; seconds: number;
  samples: { time: number; level: number; seconds: number }[];
};
type Experience = {
  onboarded: boolean; devices: LibraryDevice[];
  breakMinutes: number; dailyMinutes: number; wellness: boolean;
  logs: { time: number; message: string }[];
};
const initial: Experience = { onboarded: false, devices: [], breakMinutes: 60, dailyMinutes: 120, wellness: true, logs: [] };
const key = 'midyo/experience-v1';

function useExperienceState() {
  const { connection, disconnect, connect } = useBluetooth();
  const { audio, warning, resetPreferences } = useListening();
  const [data, setData] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previous = useRef<string | null>(null);
  const reconnectAttempt = useRef<string | null>(null);
  const routeId = audio?.route?.id;
  const id = routeId ? 'audio:' + routeId : connection ? 'ble:' + connection.device.id : null;
  const name = audio?.route?.name ?? (connection ? deviceName(connection.device) : null);
  useEffect(() => {
    if (!routeId) { reconnectAttempt.current = null; return; }
    if (connection) { reconnectAttempt.current = routeId; return; }
    if (!loaded || reconnectAttempt.current === routeId) return;
    const saved = data.devices.find(device => device.id === 'audio:' + routeId);
    reconnectAttempt.current = routeId;
    async function restore() {
      const devices = saved?.bleId ? [] : await nativeAudio?.getPairedDevices().catch(() => []) ?? [];
      const paired = devices.find(device => device.ble && device.name.toLowerCase() === audio?.route?.name.toLowerCase());
      const bleId = saved?.bleId ?? paired?.address;
      if (reconnectAttempt.current === routeId && bleId) await connect(bleId);
    }
    void restore();
  }, [routeId, loaded, connection, connect, data.devices, audio?.route?.name]);
  const level = connection?.telemetry.batteries.find(({ level }) => level !== null)?.level;
  const seconds = audio?.deviceTotalSeconds ?? 0;
  const live = useRef({ id, level, seconds, playing: audio?.playing });
  useEffect(() => { live.current = { id, level, seconds, playing: audio?.playing }; }, [id, level, seconds, audio?.playing]);
  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then(value => { if (mounted && value) setData({ ...initial, ...JSON.parse(value), devices: (JSON.parse(value).devices ?? []).map((device: LibraryDevice) => ({ ...device, sessions: device.sessions.map(session => session.end ? session : { ...session, end: session.start }) })) }); })
      .catch(() => setError('Saved device data could not be loaded.')).finally(() => { if (mounted) setLoaded(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (loaded) void AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => setError('Device data could not be saved.'));
  }, [data, loaded]);
  useEffect(() => {
    if (!loaded) return;
    if (previous.current === id) {
      if (id && connection?.device.id) {
        const bleId = connection.device.id;
        const timer = setTimeout(() => setData(state => state.devices.some(device => device.id === id && device.bleId !== bleId)
          ? { ...state, devices: state.devices.map(device => device.id === id ? { ...device, bleId } : device) } : state), 0);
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
        if (!devices.some(device => device.id === id)) devices = [...devices, { id, name, originalName: name, bleId: connection?.device.id, color: '#c8b9ff', kind: 'earbuds', sessions: [], seconds: 0, samples: [] }];
        devices = devices.map(device => device.id === id ? { ...device, bleId: connection?.device.id ?? device.bleId, sessions: [...device.sessions, { start: now }].slice(-100) } : device);
      }
      return { ...state, devices };
    });
  }, [id, name, loaded, connection?.device.id]);
  useEffect(() => {
    if (!loaded || !id) return;
    const timer = setInterval(() => {
      const current = live.current;
      if (current.id !== id) return;
      setData(state => ({ ...state, devices: state.devices.map(device => {
        if (device.id !== id) return device;
        const last = device.samples.at(-1);
        const prior = last && current.level != null && current.level > last.level ? [] : device.samples;
        const samples = current.level != null && current.playing && (!last || last.level !== current.level)
          ? [...prior, { time: Date.now(), level: current.level, seconds: current.seconds }].slice(-150) : device.samples;
        return { ...device, seconds: current.seconds, samples };
      }) }));
    }, 15000);
    return () => clearInterval(timer);
  }, [id, loaded]);
  useEffect(() => {
    if (!warning) return;
    const timeout = setTimeout(() => setData(state => ({ ...state, logs: [{ time: Date.now(), message: warning }, ...state.logs].slice(0, 50) })), 0);
    return () => clearTimeout(timeout);
  }, [warning]);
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
  return { data, loaded, error, id, current: data.devices.find(device => device.id === id), editDevice, reset,
    change: (patch: Partial<Experience>) => setData(state => ({ ...state, ...patch })) };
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
