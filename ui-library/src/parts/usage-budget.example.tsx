import { useState } from 'react';
import { UsageBudget } from '../ui/UsageBudget';

export default function Example() {
  const [limit, setLimit] = useState<number | null>(250);
  return (
    <div className="part-panel" style={{ padding: 24 }}>
      <UsageBudget
        spent={182.4}
        limit={limit}
        onLimit={setLimit}
        from="2027-01-01"
        to="2027-01-31"
        now="2027-01-18T12:00:00"
        atLimit="New runs then wait until February 1."
        parts={[
          { name: 'Orders agent', amount: 104.2 },
          { name: 'Payments agent', amount: 61.9 },
          { name: 'Stock agent', amount: 16.3 },
        ]}
      />
    </div>
  );
}
