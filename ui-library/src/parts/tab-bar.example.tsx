import { useState } from 'react';
import { TabBar } from '../ui/TabBar';

const items = [
  { id: 'today', label: 'Today', icon: 'home' as const },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' as const },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
  { id: 'clients', label: 'Clients', icon: 'users' as const },
];

export default function Example() {
  const [at, setAt] = useState('today');
  return (
    <div style={{ width: '100%', maxWidth: 390 }}>
      <TabBar items={items} current={at} onOpen={setAt} />
    </div>
  );
}
