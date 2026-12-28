import { useState } from 'react';
import { Changes, type Change } from '../ui/Changes';

const changes: Change[] = [
  { id: 'supplier', field: 'Supplier', to: 'Kestrel Tools' },
  { id: 'total', field: 'Total', to: '$1,520' },
  { id: 'arrives', field: 'Arrives', from: 'Jan 4', to: 'Dec 28' },
];

export default function Example() {
  const [applied, setApplied] = useState<string[]>();

  return (
    <Changes
      changes={changes}
      applied={applied}
      onApply={setApplied}
      onUndo={() => setApplied(undefined)}
      appliedTitle="Order updated"
    />
  );
}
