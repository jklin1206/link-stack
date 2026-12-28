import { TargetBar } from '../ui/TargetBar';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 32, width: '100%', maxWidth: 520 }}>
      <TargetBar label="Won in January" won={212000} likely={64000} target={300000} />
      <TargetBar label="Booked this week" won={4210} likely={1300} target={5000} />
    </div>
  );
}
