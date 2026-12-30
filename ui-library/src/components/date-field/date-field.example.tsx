import { useState } from 'react';
import { DateField } from './DateField';
import { addDays } from '../../base/dates';

const today = '2027-01-14';

export default function Example() {
  const [day, setDay] = useState<string | undefined>('2027-01-21');
  return (
    <DateField
      label="Deliver on"
      value={day}
      onChange={setDay}
      min={today}
      today={today}
      shortcuts={[
        { label: 'Tomorrow', value: addDays(today, 1) },
        { label: 'In a week', value: addDays(today, 7) },
        { label: 'In a month', value: addDays(today, 30) },
      ]}
      hint="Trucks leave every weekday."
    />
  );
}

export function Empty() {
  const [day, setDay] = useState<string>();
  return <DateField label="Due date" value={day} onChange={setDay} />;
}
