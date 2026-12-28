import { TimeAgo } from '../ui/TimeAgo';

const now = Date.now();
const minute = 60_000;

export default function Example() {
  return (
    <p>
      Order 4021 changed <TimeAgo date={new Date(now - 5 * minute)} />, and was made{' '}
      <TimeAgo date={new Date(now - 30 * 1440 * minute)} />.
    </p>
  );
}
