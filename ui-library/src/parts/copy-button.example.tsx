import { CopyButton } from '../ui/CopyButton';

export default function Example() {
  return <CopyButton text="PO-4021" label="Copy number" />;
}

export function BesideTheText() {
  return (
    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
      PO-4021 <CopyButton text="PO-4021" />
    </span>
  );
}
