import { useState } from 'react';
import { Button } from '../../base/Controls';
import { RollingNumber } from './RollingNumber';

export default function Example() {
  const [total, setTotal] = useState(1520);
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
      <span style={{ fontSize: 36, fontWeight: 600, letterSpacing: '-0.02em' }}>
        <RollingNumber
          value={total}
          format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
        />
      </span>
      <Button quiet onClick={() => setTotal((total * 7) % 9973)}>
        Change it
      </Button>
    </div>
  );
}
