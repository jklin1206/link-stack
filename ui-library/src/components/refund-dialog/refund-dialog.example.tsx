import { useState } from 'react';
import { Button } from '../../base/Controls';
import { RefundDialog } from './RefundDialog';

export default function Example() {
  const [most, setMost] = useState(480);
  return (
    <div className="part-box" style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
      <span role="status">${most} can go back</span>
      <RefundDialog
        most={most}
        customer="Osei Family Bakery"
        trigger={
          <Button quiet disabled={most === 0}>
            Refund
          </Button>
        }
        onConfirm={({ amount }) => setMost(most - amount)}
      />
    </div>
  );
}
