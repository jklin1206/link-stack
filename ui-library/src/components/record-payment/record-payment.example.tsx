import { useState } from 'react';
import { Button } from '../../base/Controls';
import { RecordPayment } from './RecordPayment';

export default function Example() {
  const [owed, setOwed] = useState(2400);
  return (
    <div className="part-box" style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
      <span role="status">${owed} owed</span>
      <RecordPayment
        owed={owed}
        number="INV-2027-014"
        trigger={<Button disabled={owed === 0}>Record payment</Button>}
        onRecord={({ amount }) => setOwed(owed - amount)}
      />
    </div>
  );
}
