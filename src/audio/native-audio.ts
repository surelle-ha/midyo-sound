import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export type AudioStatus = {
  route: { name: string; id: string; address?: string | null } | null;
  soundHistory?: { seconds: number; gains: number[] };
  apps: { packageName: string; name: string; seconds: number }[];
  bluetoothEnabled: boolean | null;
  playing: boolean;
  mediaActive: boolean;
  mediaMuted: boolean;
  equalizerActive: boolean;
  equalizerSupported: boolean;
  deviceTodaySeconds: number;
  deviceTotalSeconds: number;
  todaySeconds: number;
  totalSeconds: number;
  week: { date: string; seconds: number }[];
};

export type PairedDevice = { name: string; address: string; ble: boolean };

type NativeAudio = {
  getMediaAppIcon?: (packageName: string) => Promise<string | null>;
  getPairedDevices(): Promise<PairedDevice[]>;
  addListener(event: 'onAudioStatus', listener: (status: AudioStatus) => void): { remove: () => void };
  startTone(channel: string): Promise<void>;
  stopTone(): Promise<void>;
  cue(): Promise<void>;
  resetAll(): Promise<void>;
  getStatus(): Promise<AudioStatus>;
  configure(enabled: boolean, gains: number[], countTime: boolean): Promise<void>;
  updateDevice(show: boolean, name: string | null, battery: string | null, movement: string | null): Promise<void>;
  showMediaVolume(): Promise<void>;
  clearHistory(): Promise<void>;
};

export const nativeAudio = Platform.OS === 'android' ? requireOptionalNativeModule<NativeAudio>('MidyoAudio') : null;
