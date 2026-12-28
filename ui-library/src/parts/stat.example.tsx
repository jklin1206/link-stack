import { useState } from 'react';
import { Stat } from '../ui/Stat';

export default function Example() {
  return (
    <Stat
      label="Late orders"
      value="14"
      change={{ text: '6 fewer than last week', up: false, good: true }}
    />
  );
}

export function WhenItGotWorse() {
  return (
    <Stat
      label="Days to pay"
      value="41"
      change={{ text: '3 more than last month', up: true, good: false }}
    />
  );
}

export function OpensWhatIsBehind() {
  const [said, setSaid] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Stat
        label="Books out"
        value="212"
        period="Today"
        onOpen={() => setSaid('Opened the loans')}
      />
      <span role="status">{said}</span>
    </div>
  );
}
