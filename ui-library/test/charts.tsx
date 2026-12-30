import { useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart } from '../src/components/bar-chart/BarChart';
import { LineChart } from '../src/components/line-chart/LineChart';
import { PartsProvider, type Theme } from '../src/base/PartsProvider';
import { PipelineChart } from '../src/components/pipeline-chart/PipelineChart';
import { Sparkline } from '../src/components/sparkline/Sparkline';
import { StatRow } from '../src/components/stat-row/StatRow';

/** States of the charts that no example shows. Open with `?state=`. */
const dollars = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const;
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function Loads() {
  const [step, setStep] = useState(0);
  const weeks = { labels: days, values: [4, 6, 5, 8, 7] };
  const months = { labels: ['Sep', 'Oct', 'Nov', 'Dec'], values: [40, 62, 55, 90] };
  const shown = step === 2 ? months : weeks;
  return (
    <>
      <button onClick={() => setStep(step + 1)}>Next</button>
      <LineChart
        title="Loaves"
        loading={step === 1}
        labels={step === 1 ? [] : shown.labels}
        series={step === 1 ? [] : [{ name: 'Loaves', values: shown.values }]}
      />
    </>
  );
}

const states: Record<string, ComponentType> = {
  money: () => (
    <LineChart
      title="Takings"
      format={dollars}
      labels={days}
      series={[{ name: 'Takings', values: [0, 2400, 8100, 9900, 11000] }]}
    />
  ),
  whole: () => (
    <BarChart
      title="Boats in"
      labels={days}
      series={[{ name: 'Boats', values: [1, 2, 0, 3, 2] }]}
    />
  ),
  none: () => <LineChart title="Loaves" labels={[]} series={[]} />,
  zeros: () => (
    <BarChart
      title="Spoiled"
      labels={days}
      series={[{ name: 'Crates', values: [0, 0, 0, 0, 0] }]}
    />
  ),
  one: () => (
    <LineChart title="Loans" labels={['Dec 7']} series={[{ name: 'Loans', values: [12] }]} />
  ),
  spark: () => (
    <>
      <Sparkline label="Nothing" values={[]} />
      <Sparkline label="Steady" values={[5, 5, 5]} />
    </>
  ),
  long: () => (
    <>
      <LineChart
        title="Visitors"
        labels={Array.from({ length: 90 }, (_, at) => `Sep ${at + 1}`)}
        series={[{ name: 'Visitors', values: Array.from({ length: 90 }, (_, at) => at * 130) }]}
      />
      <BarChart
        title="By garden"
        labels={[
          'Walled kitchen garden',
          'Rose terrace',
          'Orchard meadow',
          'Glasshouse number two',
          'Herb spiral',
          'North border',
          'Water garden',
          'Seed nursery',
        ]}
        series={[{ name: 'Visits', values: [8, 5, 9, 4, 6, 7, 2, 3] }]}
      />
    </>
  ),
  loads: Loads,
  links: () => (
    <BarChart
      title="Catch"
      labels={days}
      series={[{ name: 'Crates', values: [4, 9, 2, 7, 5] }]}
      hrefOf={(at) => `#day-${days[at]}`}
    />
  ),
  stats: () => (
    <StatRow
      stats={[
        { label: 'Orders', value: '312', change: { text: '8%', up: true, good: true } },
        { label: 'Loaves that went out to cafés in the harbor', value: '91%' },
        { label: 'Takings', value: '$84.2K', line: '14 days', href: '#takings' },
        { label: 'Waiting', value: '7', period: 'Today' },
      ]}
    />
  ),
  stages: () => (
    <PipelineChart
      label="Open by stage"
      stages={[
        { id: 'a', name: 'Asked', amount: 58000 },
        { id: 'q', name: 'Quoted', amount: 184200 },
      ]}
    />
  ),
};

const params = new URLSearchParams(location.search);
const State = states[params.get('state') ?? 'money']!;

createRoot(document.getElementById('root')!).render(
  <PartsProvider theme={(params.get('theme') ?? 'light') as Theme}>
    <State />
  </PartsProvider>,
);
