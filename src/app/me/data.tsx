import { Trash2 } from 'lucide-react-native';
import { Alert, Text } from 'react-native';

import { MePage } from '@/components/me-ui';
import { ListeningStats } from '@/components/listening-stats';
import { Action } from '@/components/ui';
import { useListening } from '@/hooks/use-listening';

export default function DataScreen() {
  const { supported, audio, clearHistory } = useListening();

  return (
    <MePage title="Listening data" subtitle="See how much time you spend listening through Bluetooth.">
      <ListeningStats chart />
      <Text className="px-1 text-xs leading-5 text-muted">Midyo stores playback durations on this phone. It does not store the media you listen to.</Text>
      {supported && (
        <Action label="Clear listening history" icon={Trash2} secondary disabled={!audio?.totalSeconds} onPress={() => {
          Alert.alert('Clear listening history?', 'This removes the listening totals stored on this phone.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Clear history', style: 'destructive', onPress: () => void clearHistory() },
          ]);
        }} />
      )}
    </MePage>
  );
}
