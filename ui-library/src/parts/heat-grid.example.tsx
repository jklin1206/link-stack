import { HeatGrid } from '../ui/HeatGrid';

const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const values = days.map((_, d) =>
  hours.map((hour) =>
    Math.max(0, Math.round(7 - Math.abs(hour - 15) + d * 0.9 - (d === 0 ? 2 : 0))),
  ),
);

export default function Example() {
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <HeatGrid
        label="Busiest hours"
        days={days}
        hours={hours}
        values={values}
        unit={{ one: '# visit', other: '# visits' }}
      />
    </div>
  );
}
