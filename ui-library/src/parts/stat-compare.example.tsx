import { StatCompare } from '../ui/StatCompare';

export default function Example() {
  return (
    <StatCompare
      label="Spend"
      kind="money"
      period="December"
      value={35970}
      before={{ period: 'November', value: 35280 }}
    />
  );
}

export function TheFirstPeriod() {
  return <StatCompare label="Orders from the new supplier" period="December" value={2} />;
}
