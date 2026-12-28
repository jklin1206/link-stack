import { ShareBar } from '../ui/ShareBar';

export default function Example() {
  return (
    <ShareBar
      title="Cost of a delivery"
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      parts={[
        { name: 'Freight', value: 820 },
        { name: 'Duty', value: 410 },
        { name: 'Handling', value: 190 },
        { name: 'Insurance', value: 60 },
      ]}
    />
  );
}
