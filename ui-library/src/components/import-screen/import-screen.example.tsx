import { useState } from 'react';
import { ImportMapping, missingFields } from '../import-mapping/ImportMapping';
import { ImportScreen } from './ImportScreen';

const menu = {
  title: 'Harbor Tooling',
  current: 'suppliers',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
        { id: 'invoices', label: 'Invoices', icon: 'file' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Agents',
      items: [{ id: 'agents', label: 'Jobs', icon: 'agent' as const, busy: true }],
    },
  ],
  foot: 'Dana Reyes',
};

const fields = [
  { value: 'item', label: 'Item', required: true },
  { value: 'price', label: 'Price', required: true },
  { value: 'unit', label: 'Unit' },
];

export default function Example() {
  const [mapping, setMapping] = useState<Record<string, string>>({
    'Art. description': 'item',
    'Net EUR': 'price',
    'Rev.': '',
  });
  const missing = missingFields({ fields, mapping });
  return (
    <ImportScreen
      menu={menu}
      title="Import a price list"
      steps={['File', 'Columns', 'Check', 'Done']}
      current={1}
      onBack={() => {}}
      line="Nothing is saved yet."
      action={{ label: 'Check the lines', disabled: missing.length > 0, onPress: () => {} }}
    >
      <ImportMapping
        fields={fields}
        mapping={mapping}
        onChange={setMapping}
        guessed={['Art. description', 'Net EUR']}
        columns={[
          { name: 'Art. description', samples: ['End mill 6 mm', 'Drill 4 mm'] },
          { name: 'Net EUR', samples: ['38.00', '12.50'] },
          { name: 'Rev.', samples: ['B', 'A'] },
        ]}
      />
    </ImportScreen>
  );
}
