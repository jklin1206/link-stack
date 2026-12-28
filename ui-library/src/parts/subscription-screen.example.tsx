import { useState } from 'react';
import { SubscriptionScreen, type Subscription } from '../ui/SubscriptionScreen';

const start: Subscription[] = [
  {
    id: '1',
    name: 'Meridian Billing',
    line: 'Team, 12 seats',
    price: '$480',
    per: 'a month',
    state: 'active',
    date: 'Feb 1',
  },
  {
    id: '2',
    name: 'Ledger Sync',
    line: 'Bank connection for 3 accounts',
    price: '$45',
    per: 'a month',
    state: 'failed',
    date: 'Jan 12',
  },
  {
    id: '3',
    name: 'Archive storage',
    line: '500 GB',
    price: '$120',
    per: 'a year',
    state: 'paused',
    date: 'Apr 1',
  },
];

export default function Example() {
  const [list, setList] = useState(start);
  const set = (id: string, state: Subscription['state']) =>
    setList((old) => old.map((each) => (each.id === id ? { ...each, state } : each)));
  return (
    <SubscriptionScreen
      subscriptions={list}
      onChange={() => {}}
      onCancel={(id) => set(id, 'ending')}
      onResume={(id) => set(id, 'active')}
      onFix={(id) => set(id, 'active')}
      onNew={() => {}}
    />
  );
}
