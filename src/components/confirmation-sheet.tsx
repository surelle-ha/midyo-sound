import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { Trash2, X } from 'lucide-react-native';
import { BottomSheet } from '@/components/bottom-sheet';
import { Action, Notice } from '@/components/ui';

export function ConfirmationSheet({ visible, close, title, description, label, confirm }: {
  visible: boolean; close: () => void; title: string; description: string;
  label: string; confirm: () => Promise<void>;
}) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  function dismiss() {
    setError(false);
    close();
  }

  async function run() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await confirm();
      dismiss();
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <BottomSheet visible={visible} close={dismiss} title={title} busy={busy}>
    <Text className="text-sm leading-6 text-muted">{description}</Text>
    {error && <Notice>Midyo couldn’t finish this operation. Try again.</Notice>}
    <Action label={label} icon={Trash2} busy={busy} disabled={busy} onPress={() => void run()} />
    <Action label="Cancel" icon={X} secondary disabled={busy} onPress={dismiss} />
  </BottomSheet>;
}
