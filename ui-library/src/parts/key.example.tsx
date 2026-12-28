import { Key } from '../ui/Key';

export default function Example() {
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      Search everything <Key keys={['⌘', 'K']} />
    </span>
  );
}
