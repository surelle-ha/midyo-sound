import type { BatterySample } from '@/audio/battery-prediction';

export type LibraryDevice = {
  id: string; bleId?: string; originalName?: string; name: string; color: string; kind: 'earbuds' | 'headphones';
  sessions: { start: number; end?: number }[];
  seconds: number;
  samples: BatterySample[];
};

export function normalizedName(name?: string) {
  return name?.trim().replace(/\s+/g, ' ').toLowerCase() || '';
}

export function libraryBleId(device: LibraryDevice) {
  return bleIdentifier(device)?.toLowerCase();
}

function bleIdentifier(device: LibraryDevice) {
  return device.bleId ?? (device.id.startsWith('ble:') ? device.id.slice(4) : undefined);
}

function mergeDevice(primary: LibraryDevice, secondary: LibraryDevice): LibraryDevice {
  const sessions: LibraryDevice['sessions'] = [];
  for (const session of [...primary.sessions, ...secondary.sessions].sort((a, b) => a.start - b.start)) {
    const last = sessions.at(-1);
    if (!last || (last.end != null && last.end < session.start)) {
      sessions.push({ ...session });
    } else {
      last.end = last.end == null || session.end == null ? undefined : Math.max(last.end, session.end);
    }
  }
  const samples = [...new Map([...secondary.samples, ...primary.samples].map(sample => [sample.time, sample])).values()];
  return {
    ...primary,
    bleId: bleIdentifier(primary) ?? bleIdentifier(secondary),
    name: primary.name === primary.originalName && secondary.name !== secondary.originalName && secondary.originalName
      ? secondary.name : primary.name,
    color: primary.color === '#c8b9ff' ? secondary.color : primary.color,
    kind: primary.kind === 'headphones' ? primary.kind : secondary.kind,
    sessions: sessions.slice(-100),
    samples: samples.sort((a, b) => a.time - b.time).slice(-150),
    seconds: Math.max(primary.seconds, secondary.seconds),
  };
}

export function dedupeLibrary(devices: LibraryDevice[]) {
  const unique: LibraryDevice[] = [];
  // Prefer the Android audio identity so existing listening totals remain linked.
  const ordered = [...devices].sort((a, b) => Number(b.id.startsWith('audio:')) - Number(a.id.startsWith('audio:')));
  for (const device of ordered) {
    const ble = libraryBleId(device);
    const label = normalizedName(device.originalName);
    const isAudio = device.id.startsWith('audio:');
    const match = unique.findIndex(candidate => {
      if (candidate.id === device.id) return true;
      if (isAudio === candidate.id.startsWith('audio:')) return false;
      if (ble && libraryBleId(candidate) === ble) return true;
      if (!label || label !== normalizedName(candidate.originalName)) return false;
      if (ble && libraryBleId(candidate) && libraryBleId(candidate) !== ble) return false;
      return devices.filter(other => normalizedName(other.originalName) === label).length === 2;
    });
    if (match === -1) unique.push(device);
    else unique[match] = mergeDevice(unique[match], device);
  }
  return unique;
}
