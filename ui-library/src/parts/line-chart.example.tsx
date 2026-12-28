import { useState } from 'react';
import { LineChart } from '../ui/LineChart';

const weeks = ['Nov 2', 'Nov 9', 'Nov 16', 'Nov 23', 'Nov 30', 'Dec 7', 'Dec 14', 'Dec 21'];

export default function Example() {
  return (
    <LineChart
      area
      title="Orders on time"
      line="Share for each week"
      labels={weeks}
      series={[{ name: 'On time', values: [71, 74, 72, 78, 81, 80, 86, 91] }]}
      limit={{ value: 85, name: 'Goal' }}
    />
  );
}

const days = Array.from({ length: 90 }, (_, at) => ({
  label: new Date(2026, 9, 1 + at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  orders: Math.round(40 + at * 0.7 + 14 * Math.sin(at / 4) + 9 * Math.sin(at * 1.7)),
}));

export function ChangesItsRange() {
  const [range, setRange] = useState('30');
  const shown = days.slice(-Number(range));
  return (
    <LineChart
      area
      title="Orders"
      line="For each day"
      labels={shown.map(({ label }) => label)}
      series={[{ name: 'Orders', values: shown.map(({ orders }) => orders) }]}
      period={{
        value: range,
        onChange: setRange,
        options: ['7', '30', '90'].map((value) => ({ value, label: `${value} days` })),
      }}
    />
  );
}

export function MoreThanOneLine() {
  return (
    <LineChart
      title="Spend by site"
      line="Dollars for each week"
      labels={weeks}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      series={[
        { name: 'Dayton', values: [8200, 7900, 9100, 9800, 9400, 10200, 11000, 10800] },
        { name: 'Reno', values: [5100, 5600, 5300, 6100, 6000, 6400, 6200, 7100] },
        { name: 'Tulsa', values: [2400, 2300, 2900, 2600, 3100, 3000, 3500, 3300] },
      ]}
    />
  );
}

export function NothingYet() {
  return <LineChart title="Loaves sold" labels={[]} series={[]} empty="No loaves sold yet" />;
}
