import { useState } from 'react';
import { ConditionBuilder, type ConditionField, type Conditions } from '../ui/ConditionBuilder';

const fields: ConditionField[] = [
  { id: 'supplier', name: 'Supplier', kind: 'text' },
  { id: 'total', name: 'Total', kind: 'number' },
  {
    id: 'state',
    name: 'State',
    kind: 'choice',
    options: [
      { value: 'late', label: 'Late' },
      { value: 'sent', label: 'Sent' },
      { value: 'ready', label: 'Ready' },
    ],
  },
];

export default function Example() {
  const [value, setValue] = useState<Conditions>({
    match: 'all',
    rows: [
      { id: '1', field: 'state', test: 'is', value: 'late' },
      { id: '2', field: 'total', test: 'more', value: '500' },
    ],
  });
  return <ConditionBuilder fields={fields} value={value} onChange={setValue} />;
}
