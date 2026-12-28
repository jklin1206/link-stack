import { useState } from 'react';
import { BarChart } from '../ui/BarChart';

export default function Example() {
  return (
    <BarChart
      title="Late orders"
      line="By supplier, this quarter"
      labels={['Harbor', 'Kestrel', 'Hallam', 'Pike', 'Northline']}
      series={[{ name: 'Late', values: [14, 9, 6, 4, 2] }]}
    />
  );
}

const months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function Stacked() {
  return (
    <BarChart
      stacked
      overTime
      title="Who approved it"
      line="Orders for each month"
      labels={months}
      series={[
        { name: 'Agent', values: [40, 62, 88, 120, 151] },
        { name: 'People', values: [90, 82, 71, 60, 48] },
      ]}
    />
  );
}

export function SideBySide() {
  return (
    <BarChart
      overTime
      title="Quoted and paid"
      labels={months}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      series={[
        { name: 'Quoted', values: [4200, 5100, 4800, 6100, 5900] },
        { name: 'Paid', values: [3900, 4700, 4900, 5600, 5200] },
      ]}
    />
  );
}

const boats = ['Gannet', 'Little Auk', 'Marigold', 'Northern Star', 'Petrel'];

export function OpensWhatIsBehind() {
  const [said, setSaid] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12, width: '100%' }}>
      <BarChart
        title="Landings by boat"
        line="Crates this week"
        labels={boats}
        series={[{ name: 'Crates', values: [46, 31, 58, 22, 40] }]}
        onOpen={(at) => setSaid(`Opened ${boats[at]}`)}
      />
      <span role="status">{said}</span>
    </div>
  );
}
