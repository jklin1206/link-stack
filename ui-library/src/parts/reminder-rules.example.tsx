import { useState } from 'react';
import { ReminderRules, type ReminderRule } from '../ui/ReminderRules';

const start: ReminderRule[] = [
  {
    id: 'a',
    days: -3,
    on: true,
    subject: 'Invoice {number} is due soon',
    text: 'Hello {customer}, invoice {number} for {amount} is due {due}.',
  },
  {
    id: 'b',
    days: 0,
    on: false,
    subject: 'Invoice {number} is due today',
    text: 'Hello {customer}, invoice {number} for {amount} is due today.',
  },
  {
    id: 'c',
    days: 7,
    on: true,
    subject: 'Invoice {number} is a week late',
    text: 'Hello {customer}, {amount} for invoice {number} was due {due}. Has it gone out?',
  },
];

export default function Example() {
  const [rules, setRules] = useState(start);
  return (
    <ReminderRules
      rules={rules}
      onChange={setRules}
      sample={{
        customer: 'Osei Family Bakery',
        number: 'INV-2027-009',
        amount: '$3,180.00',
        due: 'Jan 12',
      }}
      next={[
        {
          id: '1',
          day: '2027-01-15',
          customer: 'Halloway & Finch Architects',
          about: '$7,040.00',
          rule: '3 days before',
        },
        {
          id: '2',
          day: '2027-01-19',
          customer: 'Osei Family Bakery',
          about: '$3,180.00',
          rule: '7 days after',
        },
      ]}
    />
  );
}
