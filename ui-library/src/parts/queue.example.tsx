import { useState } from 'react';
import { Queue, type QueueItem } from '../ui/Queue';

const orders = [
  { id: 'mills', name: 'Carbide end mills', value: '$1,520' },
  { id: 'gloves', name: 'Nitrile gloves', value: '$540' },
  { id: 'coolant', name: 'Coolant, 20 L', value: '$834' },
  { id: 'wrap', name: 'Pallet wrap', value: '$360' },
];

export default function Example() {
  const [sent, setSent] = useState(['wrap']);

  const ready = orders
    .filter((order) => !sent.includes(order.id))
    .map((order): QueueItem => {
      return { ...order, status: 'Ready', tone: 'you', action: { label: 'Send' } };
    });
  const done = orders
    .filter((order) => sent.includes(order.id))
    .map((order): QueueItem => {
      return { ...order, status: 'Sent', tone: 'ok', action: { label: 'Undo', quiet: true } };
    });

  return (
    <Queue
      label="Orders"
      groups={[
        { name: 'Your move', items: ready },
        { name: 'Sent', items: done },
      ]}
      onAction={(id) =>
        setSent((ids) => (ids.includes(id) ? ids.filter((sentId) => sentId !== id) : [...ids, id]))
      }
    />
  );
}
