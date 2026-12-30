import { useState } from 'react';
import { CommandPalette } from './CommandPalette';
import { Button } from '../../base/Controls';

export default function Example() {
  const [isOpen, setOpen] = useState(false);
  const [last, setLast] = useState('');
  const go = (name: string) => () => setLast(name);
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <Button quiet icon="search" onClick={() => setOpen(true)}>
        Search or press ⌘K
      </Button>
      {last && <span>{last}</span>}
      <CommandPalette
        open={isOpen}
        onOpenChange={setOpen}
        recent={[
          {
            id: 'fern',
            label: 'Fern & Co renewal',
            line: '$14,880 · Proposal',
            icon: 'file',
            onPress: go('Fern & Co renewal'),
          },
        ]}
        noMatch={(query) => [
          { id: 'make', label: `New deal “${query}”`, icon: 'add', onPress: go(`New: ${query}`) },
        ]}
        groups={[
          {
            name: 'Do',
            commands: [
              { id: 'new', label: 'New order', icon: 'add', keys: 'N', onPress: go('New order') },
              {
                id: 'ask',
                label: 'Ask the agent',
                icon: 'agent',
                words: 'chat help',
                onPress: go('Ask the agent'),
              },
            ],
          },
          {
            name: 'People',
            commands: [
              {
                id: 'maya',
                label: 'Maya Okafor',
                line: 'Fern & Co',
                person: { name: 'Maya Okafor' },
                tag: { text: 'Key account', tone: 'you' },
                onPress: go('Maya Okafor'),
              },
            ],
          },
          {
            name: 'Go to',
            commands: [
              { id: 'orders', label: 'Orders', icon: 'package', onPress: go('Orders') },
              { id: 'suppliers', label: 'Suppliers', icon: 'truck', onPress: go('Suppliers') },
              {
                id: 'settings',
                label: 'Settings',
                icon: 'settings',
                words: 'preferences',
                onPress: go('Settings'),
              },
            ],
          },
        ]}
      />
    </div>
  );
}
