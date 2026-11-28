import { MediaUsageList } from '@/components/media-usage';
import { MePage } from '@/components/me-ui';

export default function MediaUsage() {
  return <MePage title="Media usage" subtitle="Listening time by app for the current Bluetooth connection.">
    <MediaUsageList heading={false} />
  </MePage>;
}
