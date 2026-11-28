import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { BleErrorCode, BleManager, State, type BleError, type Device, type Subscription } from 'react-native-ble-plx';

import { batteryUpdate, readBatterySource, readTelemetry, type Battery, type BatterySource, type Telemetry } from '@/bluetooth/telemetry';
import { normalizedName } from '@/bluetooth/library';

type Issue = { message: string; settings?: 'app' | 'bluetooth' };
type Connection = { device: Device; telemetry: Telemetry };
type ActiveLink = { device: Device; discovered?: Device; disconnect?: Subscription; monitors: Subscription[]; sources?: BatterySource[]; reading: boolean; disconnecting?: boolean };
const scanDuration = 12_000;

function bluetoothIssue(state: State): Issue {
  if (state === State.PoweredOff) return { message: 'Turn on Bluetooth, then scan again.', settings: 'bluetooth' };
  if (state === State.Unauthorized) return { message: 'Allow Bluetooth access in system settings, then scan again.', settings: 'app' };
  if (state === State.Unsupported) return { message: 'Bluetooth Low Energy is unavailable on this device.' };
  return { message: 'Bluetooth is still getting ready. Try scanning again.' };
}

function scanIssue(error: BleError): Issue {
  if (error?.errorCode === BleErrorCode.BluetoothPoweredOff) return bluetoothIssue(State.PoweredOff);
  if (error?.errorCode === BleErrorCode.BluetoothUnauthorized) return bluetoothIssue(State.Unauthorized);
  if (error?.errorCode === BleErrorCode.LocationServicesDisabled) return { message: 'Turn on Location in Android settings, then scan again.' };
  if (error?.errorCode === BleErrorCode.BluetoothUnsupported) return bluetoothIssue(State.Unsupported);
  return { message: 'The Bluetooth scan could not start. Try again in a moment.' };
}

async function requestPermissions(prompt = true): Promise<Issue | null> {
  if (Platform.OS !== 'android') return null;
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
  const permissions = Number(Platform.Version) >= 31
    ? [PERMISSIONS.BLUETOOTH_SCAN, PERMISSIONS.BLUETOOTH_CONNECT]
    : [PERMISSIONS.ACCESS_FINE_LOCATION];
  const results = prompt ? await PermissionsAndroid.requestMultiple(permissions) : Object.fromEntries(await Promise.all(permissions.map(async permission => [permission, await PermissionsAndroid.check(permission) ? RESULTS.GRANTED : RESULTS.DENIED])));
  if (permissions.every((permission) => results[permission] === RESULTS.GRANTED)) return null;
  return {
    message: Number(Platform.Version) >= 31
      ? 'Midyo needs Nearby devices permission to scan.'
      : 'This version of Android requires Location permission for Bluetooth scanning.',
    settings: permissions.some((permission) => results[permission] === RESULTS.NEVER_ASK_AGAIN) ? 'app' : undefined,
  };
}

function waitForBluetooth(manager: BleManager) {
  return new Promise<State>((resolve) => {
    const timeout = setTimeout(() => {
      subscription.remove();
      resolve(State.Unknown);
    }, 6500);
    const subscription = manager.onStateChange((state) => {
      if (state === State.Unknown || state === State.Resetting) return;
      clearTimeout(timeout);
      subscription.remove();
      resolve(state);
    }, true);
  });
}

function useBluetoothSession() {
  const [available] = useState(() => Platform.OS !== 'web' && Boolean(NativeModules.BlePlx));
  const [state, setState] = useState(State.Unknown);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [scanning, setScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [connection, setConnection] = useState<Connection | null>(null);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);

  const manager = useRef<BleManager | null>(null);
  const stateSubscription = useRef<Subscription | null>(null);
  const scan = useRef<{ timer?: ReturnType<typeof setTimeout>; active: boolean } | null>(null);
  const link = useRef<ActiveLink | null>(null);
  const stopRecovery = useRef<(() => void) | null>(null);

  const stopScan = useCallback(() => {
    const current = scan.current;
    if (!current) return;
    scan.current = null;
    clearTimeout(current.timer);
    if (current.active) void manager.current?.stopDeviceScan().catch(() => {});
    setScanning(false);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      // Android can pause the activity while the Nearby devices prompt is open.
      if (next === 'background' && scan.current?.active) stopScan();
      if (next === 'background') stopRecovery.current?.();
    });
    return () => {
      subscription.remove();
      stopRecovery.current?.();
      clearTimeout(scan.current?.timer);
      scan.current = null;
      stateSubscription.current?.remove();
      link.current?.disconnect?.remove();
      link.current?.monitors.forEach((monitor) => monitor.remove());
      link.current = null;
      const current = manager.current;
      manager.current = null;
      void current?.destroy().catch(() => {});
    };
  }, [stopScan]);

  function getClient() {
    const client = manager.current ?? new BleManager();
    manager.current = client;
    stateSubscription.current ??= client.onStateChange((next) => {
      setState(next);
      if (next === State.PoweredOff || next === State.Unauthorized) clearLink();
      if (scan.current?.active && next !== State.PoweredOn) {
        setIssue(bluetoothIssue(next));
        stopScan();
      }
    }, true);
    return client;
  }

  async function ensureBluetooth(prompt = true) {
    if (!available) {
      setIssue({ message: 'Bluetooth requires the Android or iOS app.' });
      return false;
    }
    try {
      const denied = await requestPermissions(prompt);
      if (denied) { setIssue(denied); return false; }
      const next = await waitForBluetooth(getClient());
      setState(next);
      if (next !== State.PoweredOn) { setIssue(bluetoothIssue(next)); return false; }
      setIssue(null);
      return true;
    } catch {
      setIssue({ message: 'Bluetooth access could not be checked. Open system settings and try again.', settings: 'app' });
      return false;
    }
  }

  async function startScan() {
    if (scan.current || link.current?.reading || attempting.current) return;
    if (!available) {
      setIssue({ message: 'Bluetooth scanning requires the Midyo app on Android or iOS.' });
      return;
    }
    const operation = { active: false, timer: undefined as ReturnType<typeof setTimeout> | undefined };
    scan.current = operation;
    setIssue(null);
    setDevices([]);
    setHasScanned(false);
    setScanning(true);

    try {
      const permissionIssue = await requestPermissions();
      if (scan.current !== operation) return;
      if (permissionIssue) {
        setIssue(permissionIssue);
        stopScan();
        return;
      }

      const client = getClient();
      const bluetoothState = await waitForBluetooth(client);
      if (scan.current !== operation) return;
      if (bluetoothState !== State.PoweredOn) {
        setIssue(bluetoothIssue(bluetoothState));
        stopScan();
        return;
      }

      const results = new Map<string, Device>();
      operation.active = true;
      // Batch advertisement updates to keep the list stable during a scan.
      const publish = () => {
        setDevices([...results.values()].sort((left, right) => (right.rssi ?? -128) - (left.rssi ?? -128)));
      };
      const start = client.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
        if (scan.current !== operation) return;
        if (error) {
          setIssue(scanIssue(error));
          stopScan();
        } else if (device && device.isConnectable !== false) {
          results.set(device.id, device);
        }
      });
      const endsAt = Date.now() + scanDuration;
      function updateResults() {
        if (scan.current !== operation) return;
        publish();
        if (Date.now() < endsAt) {
          operation.timer = setTimeout(updateResults, 500);
        } else {
          setHasScanned(true);
          stopScan();
        }
      }
      operation.timer = setTimeout(updateResults, 500);
      await start;
    } catch (error) {
      if (scan.current === operation) {
        setIssue(scanIssue(error as BleError));
        stopScan();
      }
    }
  }

  function clearLink() {
    const current = link.current;
    link.current = null;
    current?.disconnect?.remove();
    current?.monitors.forEach((monitor) => monitor.remove());
    setConnection(null);
    setConnecting(null);
  }

  async function disconnect() {
    const current = link.current;
    if (!current || current.disconnecting) return;
    current.disconnecting = true;
    try {
      await current.device.cancelConnection();
      if (link.current === current) clearLink();
    } catch {
      if (link.current !== current) return;
      current.reading = false;
      current.disconnecting = false;
      setConnectionMessage('Could not disconnect. Try again.');
    }
  }

  function updateBattery(current: ActiveLink, id: number, update: Partial<Battery>) {
    if (link.current !== current || Object.keys(update).length === 0) return;
    setConnection((previous) => previous?.device.id === current.device.id ? {
      ...previous,
      telemetry: {
        ...previous.telemetry,
        batteries: previous.telemetry.batteries.map((battery) => battery.id === id ? { ...battery, ...update } : battery),
      },
    } : previous);
  }

  async function updateLink(current: ActiveLink, discovered: Device, remember?: (id: string) => void) {
    const { sources, telemetry } = await readTelemetry(discovered, current.device.manufacturerData);
    if (link.current !== current) return;
    current.sources = sources;
    remember?.(current.device.id);
    setConnection({ device: current.device, telemetry });
    for (const { level, health } of sources) {
      for (const characteristic of [level, health]) {
        if (!characteristic || (!characteristic.isNotifiable && !characteristic.isIndicatable)) continue;
        current.monitors.push(characteristic.monitor((error, result) => {
          if (!error && result) updateBattery(current, characteristic.serviceID, batteryUpdate(result));
        }));
      }
    }
  }

  const attempting = useRef(false);

  async function findSavedDevice(client: BleManager, names: string[], tried: string[]) {
    const labels = new Set(names.map(normalizedName).filter(Boolean));
    if ((!labels.size && !tried.length) || AppState.currentState === 'background') return null;
    const seen = new Map<string, Device>();
    const results = await new Promise<Device[]>((resolve) => {
      const timeout = setTimeout(() => finish([...seen.values()]), 5_000);
      function finish(devices: Device[]) {
        if (!stopRecovery.current) return;
        stopRecovery.current = null;
        clearTimeout(timeout);
        resolve(devices);
      }
      stopRecovery.current = () => finish([]);
      void client.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
        if (error) finish([]);
        else if (device && device.isConnectable !== false) {
          const id = device.id.toLowerCase();
          if (tried.includes(id)) finish([device]);
          else if ([device.localName, device.name].some(name => labels.has(normalizedName(name ?? undefined)))) {
            seen.set(id, device);
          }
        }
      }).catch(() => finish([]));
    });
    await client.stopDeviceScan().catch(() => {});
    // Avoid guessing between nearby devices with the same advertised name.
    return results.length === 1 ? results[0] : null;
  }

  async function connectCandidates(key: string, ids: string[], names: string[], remember?: (id: string) => void) {
    if (link.current && ids.some(id => id.toLowerCase() === link.current?.device.id.toLowerCase())) {
      remember?.(link.current.device.id);
      return link.current.device.id;
    }
    if (attempting.current || link.current) return false;
    attempting.current = true;
    setConnecting(key);
    stopScan();
    setIssue(null);
    setConnectionMessage(null);
    let current: ActiveLink | null = null;
    try {
      if (!await ensureBluetooth()) return false;
      const client = getClient();
      const tried: string[] = [];
      let connected: Device | undefined;
      for (const id of ids) {
        if (tried.includes(id.toLowerCase())) continue;
        tried.push(id.toLowerCase());
        try {
          connected = await client.connectToDevice(id, { timeout: names.length ? 4500 : 12000 });
          break;
        } catch {
          await client.cancelDeviceConnection(id).catch(() => {});
        }
      }
      if (!connected && names.length) {
        const discovered = await findSavedDevice(client, names, tried);
        if (discovered) {
          try {
            connected = await client.connectToDevice(discovered.id, { timeout: 6500 });
          } catch {
            await client.cancelDeviceConnection(discovered.id).catch(() => {});
          }
        }
      }
      if (!connected) throw new Error('Saved Bluetooth device unavailable');
      current = { device: connected, reading: true, monitors: [] };
      link.current = current;
      const session = current;
      session.disconnect = connected.onDisconnected(() => {
        if (link.current !== session) return;
        clearLink();
        setConnectionMessage(session.disconnecting ? null : 'The Bluetooth connection ended.');
      });
      const discovered = await connected.discoverAllServicesAndCharacteristics();
      session.discovered = discovered;
      await updateLink(session, discovered, remember);
      return link.current === session ? connected.id : false;
    } catch {
      if (current) await manager.current?.cancelDeviceConnection(current.device.id).catch(() => {});
      if (current && link.current === current) clearLink();
      setIssue({ message: 'Could not reconnect. Open the case, keep the device nearby, and try again. Audio pairing is available in Bluetooth settings.' });
      return false;
    } finally {
      if (current && link.current === current) current.reading = false;
      attempting.current = false;
      setConnecting(null);
    }
  }

  async function connect(device: Device | string) {
    const id = typeof device === 'string' ? device : device.id;
    return Boolean(await connectCandidates(id, [id], []));
  }

  function connectSaved(key: string, ids: string[], names: string[], remember: (id: string) => void) {
    return connectCandidates(key, ids, names, remember);
  }

  const connectedId = connection?.device.id;
  useEffect(() => {
    if (!connectedId) return;
    async function poll() {
      const current = link.current;
      if (!current?.discovered || current.reading || current.disconnecting || AppState.currentState !== 'active') return;
      current.reading = true;
      try {
        if (!await current.device.isConnected().catch(() => false)) {
          if (link.current === current) clearLink();
          return;
        }
        for (const source of current.sources ?? []) {
          if (link.current !== current) break;
          updateBattery(current, source.id, await readBatterySource(source));
        }
        if (link.current !== current) return;
        const signal = await current.discovered.readRSSI().then((result) => result.rssi).catch(() => null);
        if (signal !== null && link.current === current) {
          setConnection((previous) => previous && previous.device.id === connectedId && previous.telemetry.signal !== signal ? {
            ...previous,
            telemetry: { ...previous.telemetry, signal },
          } : previous);
        }
      } finally {
        if (link.current === current) current.reading = false;
      }
    }
    const interval = setInterval(() => void poll(), 5000);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void poll();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [connectedId]);

  return {
    available, state, issue, devices, scanning, hasScanned, connecting, connection, connectionMessage,
    startScan, stopScan, connect, connectSaved, disconnect, ensureBluetooth,
  };
}

const BluetoothContext = createContext<ReturnType<typeof useBluetoothSession> | null>(null);

export function BluetoothProvider({ children }: PropsWithChildren) {
  return createElement(BluetoothContext.Provider, { value: useBluetoothSession() }, children);
}

export function useBluetooth() {
  const session = useContext(BluetoothContext);
  if (!session) throw new Error('BluetoothProvider is required');
  return session;
}
