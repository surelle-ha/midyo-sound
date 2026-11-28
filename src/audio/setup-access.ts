import { Pedometer } from 'expo-sensors';
import { PermissionsAndroid, Platform, type Permission } from 'react-native';
export type AccessItem = { label: string; granted: boolean };

export async function setupAccess(prompt: boolean): Promise<AccessItem[]> {
  const items: AccessItem[] = [];
  if (Platform.OS === 'web') return [{ label: 'Native Bluetooth support', granted: false }];
  if (Platform.OS === 'android') {
    const version = Number(Platform.Version);
    const permissions: Permission[] = version >= 31
      ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
    if (version >= 33) permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    const results = prompt ? await PermissionsAndroid.requestMultiple(permissions) : null;
    for (const permission of permissions) {
      const label = permission.includes('SCAN') ? 'Find nearby devices' : permission.includes('CONNECT') ? 'Connect to devices' : permission.includes('NOTIFICATIONS') ? 'Listening notifications' : 'Bluetooth location access';
      items.push({ label, granted: results ? results[permission] === PermissionsAndroid.RESULTS.GRANTED : await PermissionsAndroid.check(permission) });
    }
  }
  const motion = prompt ? await Pedometer.requestPermissionsAsync() : await Pedometer.getPermissionsAsync();
  items.push({ label: 'Motion and activity access', granted: motion.granted });
  return items;
}
