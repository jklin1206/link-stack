import { Avatar } from '../ui/Avatar';

export default function Example() {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <Avatar label size="small" name="Lee Park" />
      <Avatar label name="Dana Reyes" />
      <Avatar label size="large" name="Sam Okafor" />
      <Avatar label agent size="large" name="Agent" />
    </div>
  );
}
