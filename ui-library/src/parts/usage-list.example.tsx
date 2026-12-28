import { UsageList } from '../ui/UsageList';

export default function Example() {
  return (
    <UsageList
      items={[
        { label: 'People', used: 12, limit: 15, unit: 'seats' },
        { label: 'Agent runs', used: 1840, limit: 2000, unit: 'runs', line: 'Starts again Feb 1.' },
        { label: 'File storage', used: 18, limit: 100, unit: 'GB' },
        { label: 'Invoices sent', used: 214, unit: 'invoices' },
      ]}
    />
  );
}
