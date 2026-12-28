import { useState } from 'react';
import { SplitButton } from '../ui/SplitButton';

export default function Example() {
  const [done, setDone] = useState('Not sent');
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <SplitButton
        label="Send order"
        onPress={() => setDone('Sent')}
        others={[
          { label: 'Send tomorrow at 8:00', icon: 'clock', onPress: () => setDone('Planned') },
          { label: 'Send and copy me', icon: 'mail', onPress: () => setDone('Sent with a copy') },
        ]}
      />
      <span>{done}</span>
    </div>
  );
}
