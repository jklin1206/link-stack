import { useState } from 'react';
import { PlanCards } from '../ui/PlanCards';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));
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
  return (
    <PlanCards
      plans={plans}
      recommended="company"
      current={current}
      onChoose={async (id) => {
        await wait();
        setCurrent(id);
      }}
    />
  );
}
