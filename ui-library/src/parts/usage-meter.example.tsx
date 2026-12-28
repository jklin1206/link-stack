import { UsageMeter } from '../ui/UsageMeter';

export default function Example() {
  return (
    <UsageMeter
      label="Agent runs"
      used={1860}
      limit={2000}
      unit="runs"
      line="It starts again on Feb 1."
    />
  );
}

export function PlentyLeft() {
  return <UsageMeter label="Seats" used={6} limit={20} unit="seats" />;
}

export function Full() {
  return (
    <UsageMeter
      label="Storage"
      used={50}
      limit={50}
      unit="GB"
      line="New files wait until there is room."
    />
  );
}
