import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { BleErrorCode, BleManager, State, type BleError, type Device, type Subscription } from 'react-native-ble-plx';

import { batteryUpdate, readBatterySource, readTelemetry, type Battery, type BatterySource, type Telemetry } from '@/bluetooth/telemetry';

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

async function requestPermissions(): Promise<Issue | null> {
  if (Platform.OS !== 'android') return null;
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
  const permissions = Number(Platform.Version) >= 31
    ? [PERMISSIONS.BLUETOOTH_SCAN, PERMISSIONS.BLUETOOTH_CONNECT]
    : [PERMISSIONS.ACCESS_FINE_LOCATION];
  const results = await PermissionsAndroid.requestMultiple(permissions);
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
    });
    return () => {
      subscription.remove();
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

  async function startScan() {
    if (scan.current || link.current?.reading) return;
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

  async function updateLink(current: ActiveLink, discovered: Device) {
    const { sources, telemetry } = await readTelemetry(discovered, current.device.manufacturerData);
    if (link.current !== current) return;
    current.sources = sources;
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

  async function connect(device: Device) {
    const client = manager.current;
    if (!client || link.current) return false;
    stopScan();
    setIssue(null);
    setConnectionMessage(null);
    setConnecting(device.id);
    const current: ActiveLink = { device, reading: true, monitors: [] };
    link.current = current;
    try {
      const connected = await client.connectToDevice(device.id, { timeout: 12_000 });
      if (link.current !== current) {
        await connected.cancelConnection().catch(() => {});
        return false;
      }
      current.disconnect = connected.onDisconnected(() => {
        if (link.current !== current) return;
        clearLink();
        setConnectionMessage(current.disconnecting ? null : 'The Bluetooth connection ended.');
      });
      const discovered = await connected.discoverAllServicesAndCharacteristics();
      current.discovered = discovered;
      await updateLink(current, discovered);
      return link.current === current;
    } catch {
      await client.cancelDeviceConnection(device.id).catch(() => {});
      if (link.current === current) clearLink();
      setIssue({ message: 'Could not connect. Move the device closer, put it in discovery mode, and try again.' });
      return false;
    } finally {
      if (link.current === current) {
        current.reading = false;
        setConnecting(null);
      }
    }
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
    startScan, stopScan, connect, disconnect,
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
