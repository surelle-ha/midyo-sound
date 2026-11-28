import type { DeviceKind } from '@/bluetooth/telemetry';

export const frequencies = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'];
export const profiles = [
  { name: 'Flat', gains: [0, 0, 0, 0, 0], detail: 'Even across all five bands' },
  { name: 'Bass boost', gains: [7, 4, 0, -1, 1], detail: 'More low-end weight' },
  { name: 'Voice', gains: [-3, -1, 4, 4, -1], detail: 'Brings speech and vocals forward' },
  { name: 'Bright', gains: [-2, 0, 1, 4, 6], detail: 'More presence and treble' },
] as const;

export type Appearance = 'auto' | DeviceKind;

export type Preferences = {
  name: string;
  avatarUri?: string;
  profile: string;
  gains: number[];
  customProfiles: { name: string; gains: number[] }[];
  equalizer: boolean;
  notifications: boolean;
  motion: boolean;
  history: boolean;
  appearance: Appearance;
  deviceAppearances: Record<string, Appearance>;
};

export const defaults: Preferences = {
  name: '',
  profile: 'Flat',
  gains: [...profiles[0].gains],
  customProfiles: [],
  equalizer: false,
  notifications: false,
  motion: false,
  history: true,
  appearance: 'auto',
  deviceAppearances: {},
};
