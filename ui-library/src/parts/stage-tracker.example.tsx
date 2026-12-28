import { StageTracker } from '../ui/StageTracker';

const stages = [
  { name: 'Ordered', time: 'Jan 4' },
  { name: 'Shipped', time: 'Jan 9' },
  { name: 'Customs', time: 'Now' },
  { name: 'Delivered', time: 'Jan 21' },
];

export default function Example() {
  return <StageTracker label="Order 4021" stages={stages} current={2} />;
}

export function Stuck() {
  return (
    <StageTracker
      label="Order 4021"
      stages={stages}
      current={2}
      problem="A customs form is missing."
    />
  );
}
