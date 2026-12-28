import { useState } from 'react';
import { Thread, type ThreadItem } from '../ui/Thread';

const maya = { name: 'Maya Okafor' };
const dana = { name: 'Dana Reyes' };

export default function Example() {
  const [isFailed, setFailed] = useState(true);
  const items: ThreadItem[] = [
    {
      id: '1',
      from: maya,
      side: 'customer',
      at: '2027-01-13T09:12',
      text: 'The December export stops halfway. Can you look?',
      files: [{ id: 'f', name: 'december-bookings.csv', size: 48_200 }],
    },
    { type: 'event', id: '2', at: '2027-01-13T09:20', text: 'Noor set the priority to high' },
    {
      id: '3',
      from: { name: 'Noor Haddad' },
      side: 'team',
      note: true,
      at: '2027-01-13T09:24',
      text: 'Exports over 5,000 rows time out. By month works.',
    },
    {
      id: '4',
      from: dana,
      side: 'team',
      at: '2027-01-14T09:31',
      text: 'Hi Maya, export one month at a time for now. That works today.',
      state: isFailed ? 'failed' : 'sent',
      onRetry: () => setFailed(false),
    },
  ];
  return (
    <div style={{ width: '100%', height: 440 }}>
      <Thread items={items} newSince="4" now="2027-01-14T10:00" />
    </div>
  );
}
