import { toByteArray } from 'base64-js';
import { fullUUID, type Characteristic, type Device } from 'react-native-ble-plx';

const BATTERY_SERVICE = fullUUID('180f');
const BATTERY_LEVEL = fullUUID('2a19');
const BATTERY_HEALTH = fullUUID('2bea');
const PRESENTATION_FORMAT = fullUUID('2904');
const USER_DESCRIPTION = fullUUID('2901');
const DEVICE_INFORMATION = fullUUID('180a');
const GENERIC_ACCESS = fullUUID('1800');
const APPEARANCE = fullUUID('2a01');

const batteryLabels: Partial<Record<number, string>> = {
  0x0106: 'Main battery',
  0x0107: 'Backup battery',
  0x0108: 'Auxiliary battery',
  0x010d: 'Left battery',
  0x010e: 'Right battery',
  0x010f: 'Internal battery',
  0x0110: 'External battery',
};
const deviceFields = [
  ['Manufacturer', fullUUID('2a29')],
  ['Model', fullUUID('2a24')],
  ['Firmware', fullUUID('2a26')],
  ['Hardware revision', fullUUID('2a27')],
  ['Software revision', fullUUID('2a28')],
  ['Serial number', fullUUID('2a25')],
] as const;

type Detail = { label: string; value: string };
export type DeviceKind = 'earbuds' | 'headphones';
export type Battery = { id: number; label?: string; level: number | null; health: Detail[] };
export type BatterySource = { id: number; level?: Characteristic; health?: Characteristic };
export type Telemetry = {
  batteries: Battery[];
  details: Detail[];
  services: string[];
  signal: number | null;
  kind?: DeviceKind;
};

function bytes(value?: string | null) {
  try {
    return value ? toByteArray(value) : new Uint8Array();
  } catch {
    return new Uint8Array();
  }
}

function readText(value?: string | null) {
  const data = Array.from(bytes(value)).filter((byte) => byte !== 0);
  return decodeURIComponent(data.map((byte) => '%' + byte.toString(16).padStart(2, '0')).join('')).trim();
}

function readBattery(value?: string | null) {
  const [level] = bytes(value);
  return level === undefined || level > 100 ? null : level;
}

function readBatteryLabel(value?: string | null) {
  const data = bytes(value);
  if (data.length < 7 || data[4] !== 0x01) return undefined;
  return batteryLabels[data[5] + data[6] * 256];
}

function readBatteryHealth(value?: string | null): Detail[] {
  const data = bytes(value);
  if (data.length === 0) return [];
  const flags = data[0];
  const details: Detail[] = [];
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let offset = 1;
  // Optional fields appear in flag order, with counters encoded little-endian.
  if (flags & 0x01) {
    const health = view.getUint8(offset++);
    if (health <= 100) details.push({ label: 'Battery health', value: health + '%' });
  }
  if (flags & 0x02) {
    details.push({ label: 'Charge cycles', value: String(view.getUint16(offset, true)) });
    offset += 2;
  }
  if (flags & 0x04) {
    const temperature = view.getInt8(offset++);
    const reading = temperature === 127 ? '>126' : temperature === -128 ? '<−127' : String(temperature);
    details.push({ label: 'Battery temperature', value: reading + ' °C' });
  }
  if (flags & 0x08) {
    details.push({ label: 'Deep discharges', value: String(view.getUint16(offset, true)) });
  }
  return details;
}

export function batteryUpdate(characteristic: Characteristic): Partial<Battery> {
  if (characteristic.uuid === BATTERY_LEVEL) return { level: readBattery(characteristic.value) };
  if (characteristic.uuid === BATTERY_HEALTH) {
    try {
      return { health: readBatteryHealth(characteristic.value) };
    } catch {
      return {};
    }
  }
  return {};
}

export async function readBatterySource(source: BatterySource) {
  const update: Partial<Battery> = {};
  for (const characteristic of [source.level, source.health]) {
    if (!characteristic?.isReadable) continue;
    const read = await characteristic.read().catch(() => null);
    if (read) Object.assign(update, batteryUpdate(read));
  }
  return update;
}

export function deviceName(device: Device) {
  return device.localName?.trim() || device.name?.trim() || 'Unnamed device';
}

export function batteryPart(label?: string): 'left' | 'right' | 'case' | undefined {
  if (/\bcase\b/i.test(label ?? '')) return 'case';
  if (/\bleft\b/i.test(label ?? '')) return 'left';
  if (/\bright\b/i.test(label ?? '')) return 'right';
}

export async function readTelemetry(device: Device, manufacturerData: string | null) {
  const services = await device.services();
  const batteries: Battery[] = [];
  const details: Detail[] = [];
  const sources: BatterySource[] = [];
  let kind: DeviceKind | undefined;

  for (const service of services) {
    if (![BATTERY_SERVICE, DEVICE_INFORMATION, GENERIC_ACCESS].includes(service.uuid)) continue;
    const characteristics = await service.characteristics().catch(() => []);
    if (service.uuid === BATTERY_SERVICE) {
      const level = characteristics.find(({ uuid }) => uuid === BATTERY_LEVEL);
      const health = characteristics.find(({ uuid }) => uuid === BATTERY_HEALTH);
      if (!level && !health) continue;
      const source = { id: service.id, level, health };
      const descriptors = await level?.descriptors().catch(() => []) ?? [];
      const name = await descriptors.find(({ uuid }) => uuid === USER_DESCRIPTION)?.read()
        .then((descriptor) => readText(descriptor.value)).catch(() => undefined);
      const label = name || await descriptors.find(({ uuid }) => uuid === PRESENTATION_FORMAT)?.read()
        .then((descriptor) => readBatteryLabel(descriptor.value)).catch(() => undefined);
      batteries.push({ id: source.id, level: null, label, health: [], ...await readBatterySource(source) });
      sources.push(source);
      continue;
    }

    if (service.uuid === GENERIC_ACCESS) {
      const appearance = characteristics.find(({ uuid, isReadable }) => uuid === APPEARANCE && isReadable);
      const [low, high] = bytes((await appearance?.read().catch(() => null))?.value);
      const value = low + high * 256;
      if (value === 0x0941) kind = 'earbuds';
      if (value === 0x0943) kind = 'headphones';
      continue;
    }

    for (const [label, uuid] of deviceFields) {
      const characteristic = characteristics.find((entry) => entry.uuid === uuid);
      if (!characteristic?.isReadable) continue;
      const value = await characteristic.read().then((result) => readText(result.value)).catch(() => '');
      if (value) details.push({ label, value });
    }
  }

  const [low, high] = bytes(manufacturerData);
  if (low !== undefined && high !== undefined) {
    details.push({ label: 'Bluetooth company ID', value: '0x' + (low + high * 256).toString(16).toUpperCase().padStart(4, '0') });
  }
  const signal = await device.readRSSI().then((result) => result.rssi).catch(() => null);
  return {
    sources,
    telemetry: { batteries, details, services: services.map(({ uuid }) => uuid), signal, kind } satisfies Telemetry,
  };
}
