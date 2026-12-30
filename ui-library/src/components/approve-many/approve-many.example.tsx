import { useState } from 'react';
import { ApproveMany } from './ApproveMany';
import { Tag } from '../../base/Controls';

const invoices = [
  { id: '2207', supplier: 'Harbor Tooling', total: 1556, check: 'Price changed' },
  { id: '0412', supplier: 'Kestrel Supply', total: 834, check: '' },
  { id: '8821', supplier: 'Northline Safety', total: 540, check: '' },
  { id: '3305', supplier: 'Hallam Industrial', total: 2115, check: '' },
  { id: '0099', supplier: 'Pike & Sons', total: 360, check: 'No order found' },
];

export default function Example() {
  const [approved, setApproved] = useState<string[]>([]);
  return (
    <ApproveMany
      label="Invoices"
      rows={invoices.filter(({ id }) => !approved.includes(id))}
      safe={invoices.filter(({ check }) => !check).map(({ id }) => id)}
      rest="2 need a look before you approve them."
      idOf={(invoice) => invoice.id}
      nameOf={(invoice) => invoice.supplier}
      onApprove={async (ids) => {
        await new Promise((done) => setTimeout(done, 500));
        setApproved((old) => [...old, ...ids]);
      }}
      onUndo={(ids) => setApproved((old) => old.filter((id) => !ids.includes(id)))}
      columns={[
        { id: 'supplier', name: 'Supplier', cell: (invoice) => invoice.supplier },
        {
          id: 'check',
          name: 'Check',
          cell: ({ check }) => <Tag tone={check ? 'you' : 'ok'}>{check || 'Matches'}</Tag>,
        },
        {
          id: 'total',
          name: 'Total',
          number: true,
          cell: (invoice) => `$${invoice.total.toLocaleString('en-US')}`,
          sort: (invoice) => invoice.total,
        },
      ]}
    />
  );
}
