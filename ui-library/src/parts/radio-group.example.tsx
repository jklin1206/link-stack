import { useState } from 'react';
import { RadioGroup } from '../ui/RadioGroup';

export default function Example() {
  const [speed, setSpeed] = useState('ground');
  return (
    <RadioGroup
      label="Shipping"
      value={speed}
      onChange={setSpeed}
      options={[
        { value: 'ground', label: 'Ground', line: '3 to 5 days, $18' },
        { value: 'air', label: 'Air', line: 'Tomorrow, $64' },
        { value: 'pickup', label: 'Pick up', disabled: true, line: 'The dock is closed' },
      ]}
    />
  );
}
