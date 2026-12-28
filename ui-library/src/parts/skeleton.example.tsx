import { Skeleton } from '../ui/Skeleton';

export default function Example() {
  return <Skeleton shape="rows" count={4} />;
}

export function Lines() {
  return <Skeleton />;
}

export function Cards() {
  return <Skeleton shape="card" count={2} />;
}
