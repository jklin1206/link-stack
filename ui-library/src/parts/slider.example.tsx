import { useState } from 'react';
import { Slider } from '../ui/Slider';

export default function Example() {
  const [limit, setLimit] = useState(85);
  return (
    <Slider
      label="How sure the agent must be"
      value={limit}
      onChange={setLimit}
      min={50}
      format={{ style: 'unit', unit: 'percent' }}
      hint={`About ${Math.round((limit - 40) / 3)} orders a day will wait for you.`}
    />
  );
}
