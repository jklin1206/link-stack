import { useState } from 'react';
import { BillingScreen } from '../ui/BillingScreen';
const wait = () => new Promise<void>((done) => setTimeout(done, 500));

const menu = {
  title: 'Harbor Tooling',
  current: 'plan',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Workspace',
      items: [
        { id: 'people', label: 'People', icon: 'users' as const },
        { id: 'plan', label: 'Plan and bills', icon: 'card' as const },
      ],
    },
  ],
  foot: 'Dana Reyes',
};
const plans = [
  {
    id: 'start',
    name: 'Start',
    amount: { month: 0, year: 0 },
    per: 'free for one person',
    line: 'To try it with one person.',
    points: ['1 agent', '50 runs a month'],
    change: 'You go down on Jan 31. The second agent stops then.',
  },
  {
    id: 'team',
    name: 'Team',
    amount: { month: 50, year: 40 },
    per: 'per person each month',
    line: 'For a team that buys every week.',
    points: ['5 agents', '2,000 runs a month', 'Shared rules'],
    change: '$480 a month for 12 people, from today.',
  },
  {
    id: 'company',
    name: 'Company',
    amount: { month: 90, year: 75 },
    per: 'per person each month',
    line: 'For many sites and strict rules.',
    points: ['Agents without a limit', 'Company sign-in', 'A log of every change'],
    change: '$900 a month for 12 people, from today. The rest of this month is taken off.',
  },
];

export default function Example() {
  const [current, setCurrent] = useState('team');
  const [note, setNote] = useState('');
  return (
    <BillingScreen
      menu={menu}
      {...(note && { notice: { title: note, onDismiss: () => setNote('') } })}
      current={{
        name: plans.find((each) => each.id === current)!.name,
        price: '$480',
        per: 'each month for 12 people',
        next: { date: 'Feb 1', amount: '$480' },
        onChange: () => setNote('Opening the plans.'),
        onCancel: () => setNote('Opening cancel.'),
      }}
      usage={[
        { label: 'People', used: 12, limit: 15, unit: 'seats' },
        { label: 'Runs', used: 1840, limit: 2000, unit: 'runs', line: 'Starts again on Feb 1.' },
      ]}
      plans={{
        plans,
        current,
        onChoose: async (id) => {
          await wait();
          setCurrent(id);
        },
      }}
      payment={{ line: 'Card that ends in 4417', onChange: () => {} }}
      email={{ line: 'books@example.com', onChange: () => {} }}
      bills={[
        { id: '1', date: 'Jan 1, 2027', amount: '$480', state: { text: 'Paid', tone: 'ok' } },
        { id: '2', date: 'Dec 1, 2026', amount: '$440', state: { text: 'Paid', tone: 'ok' } },
      ]}
      onDownload={() => setNote('The bill is in your downloads.')}
    />
  );
}
