import { useState } from 'react';
import { ActivityFeed } from './ActivityFeed';
import { Button } from '../../base/Controls';

export default function Example() {
  const [isUndone, setUndone] = useState(false);
  return (
    <ActivityFeed
      days={[
        {
          name: 'Today',
          items: [
            {
              id: '1',
              who: 'Agent',
              agent: true,
              did: isUndone ? 'put Order 4021 back to Harbor' : 'moved Order 4021 to Kestrel',
              time: '9:20',
              ...(!isUndone && { onUndo: () => setUndone(true) }),
            },
            { id: '2', who: 'Dana Reyes', did: 'approved 3 invoices', time: '9:02' },
          ],
        },
        {
          name: 'Yesterday',
          items: [
            { id: '3', who: 'Lee Park', did: 'added 20 boxes of gloves', time: '16:40' },
            {
              id: '4',
              who: 'Lee Park',
              did: 'planned a delivery for Friday',
              time: '11:05',
              cancelled: true,
            },
          ],
        },
      ]}
    />
  );
}

const coming: [string, string][] = [
  ['Import', 'created Order 4471'],
  ['Dana Reyes', 'approved the quote from Kestrel'],
  ['Sync', 'changed the price on 3 lines'],
  ['Lee Park', 'sent Order 4472 to Harbor'],
];

export function Live() {
  const [count, setCount] = useState(3);
  const items = Array.from({ length: count }, (_, at) => {
    const [who, did] = coming[at % coming.length]!;
    return { id: `${at}`, who, did, time: `9:${10 + at}` };
  });
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start', width: '100%' }}>
      <Button quiet onClick={() => setCount(count + 1)}>
        Let something happen
      </Button>
      <ActivityFeed live days={[{ name: 'Today', items: items.reverse() }]} />
    </div>
  );
}
