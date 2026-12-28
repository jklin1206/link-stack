import { Sparkline } from '../ui/Sparkline';

export default function Example() {
  return (
    <span style={{ display: 'inline-flex', gap: 14, alignItems: 'center' }}>
      End mills
      <Sparkline
        label="Up from 40 to 62 in eight weeks"
        values={[40, 44, 41, 48, 52, 50, 57, 62]}
      />
      62
    </span>
  );
}
