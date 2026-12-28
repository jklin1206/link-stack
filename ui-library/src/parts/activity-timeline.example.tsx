import { useState } from 'react';
import { ActivityTimeline, type TimelineEntry } from '../ui/ActivityTimeline';

const start: TimelineEntry[] = [
  {
    id: '5',
    kind: 'meeting',
    who: 'Noor Haddad',
    at: '2027-01-18T14:00',
    title: 'Kickoff at the front desk',
    cancelled: true,
  },
  {
    id: '1',
    kind: 'call',
    who: 'Dana Reyes',
    at: '2027-01-14T09:30',
    outcome: 'Connected',
    minutes: 18,
    text: 'Budget is approved. They want the rollout in two stages.',
  },
  {
    id: '2',
    kind: 'change',
    who: 'Dana Reyes',
    at: '2027-01-14T09:52',
    title: 'moved the stage to Proposal',
  },
  {
    id: '3',
    kind: 'note',
    who: 'Noor Haddad',
    at: '2027-01-13T16:10',
    text: 'Legal wants our data terms before they sign.',
  },
  {
    id: '4',
    kind: 'email',
    who: 'Dana Reyes',
    at: '2027-01-11T11:02',
    title: 'Pricing for 40 seats',
    text: 'Sent the two options we talked about.',
  },
];

export default function Example() {
  const [entries, setEntries] = useState(start);
  return (
    <ActivityTimeline
      now="2027-01-14T10:00"
      entries={entries}
      most={4}
      onEdit={(id, text) =>
        setEntries((old) => old.map((each) => (each.id === id ? { ...each, text } : each)))
      }
      onDelete={(id) => {
        const entry = entries.find((each) => each.id === id)!;
        setEntries((old) => old.filter((each) => each.id !== id));
        return () => setEntries((old) => [...old, entry]);
      }}
    />
  );
}
