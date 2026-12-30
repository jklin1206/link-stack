import { useState } from 'react';
import { Button } from '../../base/Controls';
import { EdgeStrip } from './EdgeStrip';

const beds = ['Herbs', 'Tomatoes', 'Beans', 'Squash', 'Berries', 'Cut flowers', 'Seedlings'];

export default function Example() {
  const [bed, setBed] = useState('Herbs');
  return (
    <div style={{ width: '100%', maxWidth: 360 }}>
      <EdgeStrip aria-label="Garden beds">
        {beds.map((name) => (
          <Button
            key={name}
            quiet={name !== bed}
            aria-pressed={name === bed}
            onClick={() => setBed(name)}
          >
            {name}
          </Button>
        ))}
      </EdgeStrip>
    </div>
  );
}
