import { useState } from 'react';
import { ContextMenu } from '../ui/ContextMenu';

export default function Example() {
  const [last, setLast] = useState('Right-click here');
  return (
    <ContextMenu
      items={[
        { label: 'Open', icon: 'external', onPress: () => setLast('Opened') },
        { label: 'Copy number', icon: 'copy', onPress: () => setLast('Copied') },
        'line',
        { label: 'Archive', icon: 'folder', onPress: () => setLast('Archived') },
      ]}
    >
      <div
        style={{
          padding: '36px 60px',
          borderRadius: 'var(--part-radius)',
          background: 'var(--part-face)',
          boxShadow: 'var(--part-shadow)',
        }}
      >
        {last}
      </div>
    </ContextMenu>
  );
}
