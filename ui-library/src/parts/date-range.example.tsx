import { useState } from 'react';
import { DateRange } from '../ui/DateRange';

export default function Example() {
  const [range, setRange] = useState({ from: '2027-01-04', to: '2027-01-15' });
  return (
    <DateRange
      label="Period"
      today="2027-01-14"
      value={range}
      onChange={setRange}
      shortcuts={[
        { label: 'This week', from: '2027-01-11', to: '2027-01-17' },
        { label: 'Last month', from: '2026-12-01', to: '2026-12-31' },
      ]}
    />
  );
}
