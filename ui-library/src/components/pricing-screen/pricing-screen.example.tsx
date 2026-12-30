import { useState } from 'react';
import { Button } from '../../base/Controls';
import { PricingScreen } from './PricingScreen';

const plans = [
  {
    id: 'start',
    name: 'Start',
    amount: { month: 0, year: 0 },
    per: 'free for one person',
    line: 'To send your first invoices.',
    points: ['5 invoices a month', 'Card payments', 'One person'],
  },
  {
    id: 'team',
    name: 'Team',
    amount: { month: 30, year: 24 },
    per: 'per person each month',
    line: 'For a studio that bills every week.',
    points: ['Invoices without a limit', 'Automatic reminders', 'Your logo and color'],
  },
  {
    id: 'company',
    name: 'Company',
    amount: { month: 60, year: 50 },
    per: 'per person each month',
    line: 'For several teams and an accountant.',
    points: ['Everything in Team', 'Company sign-in', 'A log of every change', 'Webhooks'],
  },
];

export default function Example() {
  const [said, setSaid] = useState('');
  return (
    <PricingScreen
      brand="Meridian Billing"
      head={
        <Button quiet onClick={() => setSaid('Sign in')}>
          Sign in
        </Button>
      }
      title="Get paid without chasing"
      line="Every plan starts with 14 days of Team. No card needed."
      plans={{
        plans,
        recommended: 'team',
        pick: {
          label: (plan) => (plan.id === 'start' ? 'Start free' : `Try ${plan.name}`),
          onPick: (id) => setSaid(id),
        },
      }}
      compare={[
        {
          name: 'Invoices',
          rows: [
            { name: 'Invoices a month', values: ['5', 'No limit', 'No limit'] },
            { name: 'Automatic reminders', values: [false, true, true] },
            { name: 'Your logo and color', values: [false, true, true] },
          ],
        },
        {
          name: 'Administration',
          rows: [
            { name: 'People', values: ['1', 'Up to 25', 'No limit'] },
            { name: 'Company sign-in', values: [false, false, true] },
            { name: 'Audit log', values: [false, false, true] },
          ],
        },
      ]}
      questions={[
        {
          id: 'card',
          question: 'What do card payments cost?',
          answer: '1.5% and 20 cents for each payment. Bank transfers are free.',
        },
        {
          id: 'leave',
          question: 'Can I cancel at any time?',
          answer: 'Yes. You keep your invoices and can download all of them.',
        },
        {
          id: 'switch',
          question: 'Can I change plans later?',
          answer: `Yes. ${said ? '' : 'You pay the difference for the rest of the month.'}`,
        },
      ]}
    />
  );
}
