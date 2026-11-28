import { Alert, Text } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { MePage } from '@/components/me-ui';
import { Action } from '@/components/ui';
import { useExperience } from '@/hooks/use-experience';
import { router } from 'expo-router';
export default function Developer() {
  const { reset } = useExperience();
  return <MePage title="Developer">
    <Text className="text-sm leading-6 text-muted">Reset removes profiles, onboarding, settings, device identities, connection history, battery samples, and listening totals. Android permission choices stay in system settings.</Text>
    <Action secondary label="Reset entire app" icon={Trash2} onPress={() => Alert.alert('Reset Midyo?', 'All Midyo data on this phone will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => void reset().then(() => router.replace('/')).catch(() => Alert.alert('Reset failed', 'Try again.')) },
    ])} />
  </MePage>;
}
