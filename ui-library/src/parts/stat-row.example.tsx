import { StatRow } from '../ui/StatRow';

export default function Example() {
  return (
    <StatRow
      stats={[
        {
          label: 'Orders',
          value: '312',
          change: { text: '8%', up: true, good: true },
          compare: 'than last month',
          trend: { label: 'Up from 248 to 312 in six months', values: [248, 262, 255, 290, 312] },
        },
        {
          label: 'On time',
          value: '91%',
          change: { text: '5 points', up: true, good: true },
          compare: 'than last month',
        },
        {
          label: 'Spend',
          value: '$84.2K',
          change: { text: '3%', up: true, good: false },
          compare: 'than last month',
        },
      ]}
    />
  );
}
