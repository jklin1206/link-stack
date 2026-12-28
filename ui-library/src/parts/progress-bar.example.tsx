import { ProgressBar } from '../ui/ProgressBar';

export default function Example() {
  return <ProgressBar label="Reading invoices" value={42} max={60} text="42 of 60" />;
}

export function Stopped() {
  return (
    <ProgressBar
      label="Reading invoices"
      value={42}
      max={60}
      text="42 of 60"
      problem="The connection was lost. 42 are safe."
    />
  );
}
