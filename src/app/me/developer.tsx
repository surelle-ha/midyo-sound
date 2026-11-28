import { Text } from 'react-native';
import { useState } from 'react';
import { Trash2 } from 'lucide-react-native';
import { MePage } from '@/components/me-ui';
import { Action } from '@/components/ui';
import { useExperience } from '@/hooks/use-experience';
import { router } from 'expo-router';
import { ConfirmationSheet } from '@/components/confirmation-sheet';
export default function Developer() {
  const { reset } = useExperience();
  const [confirming, setConfirming] = useState(false);
  return <MePage title="Developer">
    <Text className="text-sm leading-6 text-muted">Reset removes profiles, onboarding, settings, device identities, connection history, battery samples, and listening totals. Android permission choices stay in system settings.</Text>
    <Action secondary label="Reset entire app" icon={Trash2} onPress={() => setConfirming(true)} />
    <ConfirmationSheet visible={confirming} close={() => setConfirming(false)} title="Reset Midyo?"
      description="This deletes all Midyo data on this phone, including achievements, and restarts onboarding."
      label="Reset entire app" confirm={async () => { await reset(); router.replace('/'); }} />
  </MePage>;
}
