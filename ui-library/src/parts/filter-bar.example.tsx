import { useState } from 'react';
import { FilterBar } from '../ui/FilterBar';

export default function Example() {
  const [values, setValues] = useState<Record<string, string[]>>({ state: ['late', 'sent'] });
  const [text, setText] = useState('');
  return (
    <FilterBar
      search={{ value: text, onChange: setText, placeholder: 'Search orders' }}
      count={14}
      values={values}
      onChange={setValues}
      filters={[
        {
          id: 'state',
          name: 'State',
          many: true,
          options: [
            { value: 'late', label: 'Late', count: 9 },
            { value: 'sent', label: 'Sent', count: 5 },
            { value: 'ready', label: 'Ready', count: 21 },
          ],
        },
        {
          id: 'supplier',
          name: 'Supplier',
          options: [
            { value: 'harbor', label: 'Harbor' },
            { value: 'kestrel', label: 'Kestrel' },
          ],
        },
      ]}
    />
  );
}
