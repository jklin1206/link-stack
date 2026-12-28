import { useState } from 'react';
import { ImportMapping } from '../ui/ImportMapping';

export default function Example() {
  const [mapping, setMapping] = useState<Record<string, string>>({
    'Art. description': 'item',
    'Net EUR': '',
    'Rev.': '',
  });
  return (
    <ImportMapping
      mapping={mapping}
      onChange={setMapping}
      guessed={['Art. description']}
      fields={[
        { value: 'item', label: 'Item', required: true },
        { value: 'price', label: 'Price', required: true },
        { value: 'unit', label: 'Unit' },
      ]}
      columns={[
        { name: 'Art. description', samples: ['End mill 6 mm', 'Drill 4 mm'] },
        { name: 'Net EUR', samples: ['38.00', '12.50'] },
        { name: 'Rev.', samples: ['B', 'A'] },
      ]}
    />
  );
}
