import { useState } from 'react';
import { ActivityFeed } from '../ui/ActivityFeed';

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
