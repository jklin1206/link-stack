import { useState } from 'react';
import { InvoiceEditor } from './InvoiceEditor';
import type { InvoiceData } from '../../base/invoice';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));
const customers = [
  {
    id: 'halloway',
    name: 'Halloway & Finch Architects',
    lines: ['240 Mercer Row', 'Bristol BS2 0QP'],
    email: 'accounts@halloway.example',
  },
  {
    id: 'osei',
    name: 'Osei Family Bakery',
    lines: ['7 Harbour Lane', 'Leith EH6 6LU'],
    email: 'ama@oseibakery.example',
  },
];
const start: InvoiceData = {
  number: 'INV-2027-015',
  seller: { name: 'Meridian Studio', color: '#3b5bdb', lines: ['18 Canal Street', 'Amsterdam'] },
  customer: { name: '' },
  issued: '2027-01-14',
  due: '2027-02-13',
  currency: 'USD',
  taxRates: [
    { id: 'std', name: 'VAT', rate: 0.2 },
    { id: 'low', name: 'VAT', rate: 0.09 },
  ],
  lines: [{ id: '1', name: 'Design work', count: 12.5, unit: 'h', price: 120, tax: 'std' }],
};

export default function Example() {
  const [value, setValue] = useState(start);
  return (
    <InvoiceEditor
      value={value}
      onChange={setValue}
      customers={customers}
      saved={[
        { id: 'a', name: 'Site photography', price: 850, unit: 'days', tax: 'std' },
        { id: 'b', name: 'Retainer, one month', price: 2400, tax: 'std' },
      ]}
      onSave={wait}
      onSend={wait}
      onBack={() => {}}
    />
  );
}
