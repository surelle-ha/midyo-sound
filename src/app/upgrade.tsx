import { Text } from 'react-native';
import { MePage } from '@/components/me-ui';

export default function UpgradeScreen() {
  return <MePage title="Upgrade">
    <Text className="text-sm leading-6 text-muted">There are no upgrades available in this version of Midyo.</Text>
  </MePage>;
}
