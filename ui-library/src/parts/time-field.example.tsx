import { useState } from 'react';
import { TimeField } from '../ui/TimeField';

export default function Example() {
  const [time, setTime] = useState('09:30');
  return (
    <TimeField
      label="Pickup"
      value={time}
      onChange={setTime}
      from="07:00"
      to="17:00"
      taken={[{ time: '12:00', why: 'Dock crew at lunch' }]}
      hint="The dock is open from 7 to 5."
    />
  );
}
