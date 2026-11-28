import { Trash2 } from 'lucide-react-native';
import { Text } from 'react-native';
import { useState } from 'react';

import { MePage } from '@/components/me-ui';
import { ListeningStats } from '@/components/listening-stats';
import { Action } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';
import { useExperience } from '@/hooks/use-experience';
import { ConfirmationSheet } from '@/components/confirmation-sheet';

export default function DataScreen() {
  const { supported, audio } = useListening();
  const { clearListeningHistory, data } = useExperience();
  const [confirming, setConfirming] = useState(false);

  return (
    <MePage title="Listening data" subtitle="See how much time you spend listening through Bluetooth.">
      <ListeningStats chart />
      <Text className="px-1 text-xs leading-5 text-muted">Midyo stores playback durations on this phone. It does not store the media you listen to.</Text>
      {supported && (
        <Action label="Clear listening history" icon={Trash2} secondary
          disabled={!audio?.totalSeconds && !audio?.apps.length && !data.devices.some(device => device.seconds || device.samples.length)}
          onPress={() => setConfirming(true)} />
      )}
      <ConfirmationSheet visible={confirming} close={() => setConfirming(false)} title="Clear listening history?"
        description="This clears listening totals, app usage, Sound DNA listening data, and battery samples. Your devices and earned achievements stay saved."
        label="Clear history" confirm={clearListeningHistory} />
    </MePage>
  );
}
