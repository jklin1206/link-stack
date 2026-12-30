import { useState } from 'react';
import { Automation, type AutomationValue } from './Automation';
import type { ConditionField } from '../condition-builder/ConditionBuilder';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));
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
  const [value, setValue] = useState<AutomationValue>({
    when: 'late',
    conditions: { match: 'all', rows: [{ id: '1', field: 'total', test: 'more', value: '500' }] },
    steps: [
      { id: '1', action: 'find', asks: false },
      { id: '2', action: 'email', asks: true },
    ],
  });
  const [saved, setSaved] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Automation
        starts={[
          { value: 'late', label: 'An order is late' },
          { value: 'new', label: 'An invoice comes in' },
        ]}
        fields={fields}
        actions={[
          { value: 'find', label: 'Find another supplier' },
          { value: 'note', label: 'Write a note on the order' },
          { value: 'email', label: 'Email the supplier', always: true },
        ]}
        value={value}
        onChange={setValue}
        fits="It fits 12 orders of the last 30 days."
        onSave={async () => {
          await wait();
          setSaved(JSON.stringify(value));
        }}
      />
      {saved === JSON.stringify(value) && <p role="status">It is on.</p>}
    </div>
  );
}
