import { useState } from 'react';
import { Calendar } from '../ui/Calendar';

export default function Example() {
  const [day, setDay] = useState('2027-01-14');
  return (
    <Calendar
      from={day}
      onPick={setDay}
      today="2027-01-12"
      marked={['2027-01-08', '2027-01-19', '2027-01-21']}
    />
  );
}

export function Range() {
  return <Calendar from="2027-01-11" to="2027-01-20" today="2027-01-12" onPick={() => {}} />;
}
