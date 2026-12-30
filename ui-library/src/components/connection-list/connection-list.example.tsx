import { useState } from 'react';
import { ConnectionList, type ConnectionListProps } from './ConnectionList';
import { Icon } from '../../base/Controls';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));

const start: ConnectionListProps['connections'] = [
  {
    id: 'mail',
    name: 'Company mail',
    logo: <Icon name="mail" />,
    line: 'Finds invoices, and sends orders once you approve them.',
    state: 'on',
    note: 'Last read 4 minutes ago',
  },
  {
    id: 'books',
    name: 'Accounting',
    logo: <Icon name="card" />,
    line: 'Gets each paid invoice.',
    state: 'broken',
    note: 'The password changed on Jan 12. Nothing came in since.',
  },
  {
    id: 'files',
    name: 'Shared files',
    logo: <Icon name="folder" />,
    line: 'Reads price lists.',
    state: 'off',
  },
];

export default function Example() {
  const [connections, setConnections] = useState(start);
  const set = (id: string, change: { state: 'on' | 'off'; note: string }) =>
    setConnections((old) => old.map((each) => (each.id === id ? { ...each, ...change } : each)));
  return (
    <ConnectionList
      connections={connections}
      onConnect={async (id) => {
        await wait();
        set(id, { state: 'on', note: 'Reads for the first time now' });
      }}
      onDisconnect={(id) => set(id, { state: 'off', note: '' })}
    />
  );
}
