import { useState } from 'react';
import { SegmentedControl } from '../ui/SegmentedControl';

export default function Example() {
  const [view, setView] = useState('week');
  return (
    <SegmentedControl
      label="Period"
      value={view}
      onChange={setView}
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]}
    />
  );
}
