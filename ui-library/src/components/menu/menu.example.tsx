import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Menu } from './Menu';

export default function Example() {
  const [last, setLast] = useState('Nothing chosen');
  const pick = (what: string) => () => setLast(what);
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <Menu
        trigger={<Button quiet>Actions</Button>}
        items={[
          { label: 'Edit', icon: 'edit', keys: 'E', onPress: pick('Edit') },
          { label: 'Copy link', icon: 'link', onPress: pick('Copy link') },
          {
            label: 'Send again',
            icon: 'mail',
            reason: 'The harbor office has not opened it yet',
            onPress: pick('Send again'),
          },
          {
            label: 'Move to',
            icon: 'folder',
            items: [
              { label: 'Dayton', onPress: pick('Moved to Dayton') },
              { label: 'Reno', checked: true, onPress: pick('Moved to Reno') },
            ],
          },
          'line',
          { label: 'Delete', icon: 'trash', danger: true, onPress: pick('Delete') },
        ]}
      />
      <span>{last}</span>
    </div>
  );
}
