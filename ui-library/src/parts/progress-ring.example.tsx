import { ProgressRing } from '../ui/ProgressRing';

export default function Example() {
  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <ProgressRing label="Orders checked" value={68} />
      <ProgressRing label="Steps done" value={3} max={5} text="3/5" />
    </div>
  );
}
