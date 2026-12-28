import { useState } from 'react';
import { Table } from '../ui/Table';
import { ViewOptions } from '../ui/ViewOptions';

type Order = { id: string; name: string; supplier: string; city: string; total: string };
const orders: Order[] = [
  { id: '1', name: 'End mills', supplier: 'Harbor', city: 'Dayton', total: '$1,520' },
  { id: '2', name: 'Gloves', supplier: 'Northline', city: 'Boise', total: '$540' },
  { id: '3', name: 'Coolant', supplier: 'Kestrel', city: 'Reno', total: '$834' },
];
const columns = [
  { id: 'name', name: 'Order', fixed: true, cell: (order: Order) => order.name },
  { id: 'supplier', name: 'Supplier', cell: (order: Order) => order.supplier },
  { id: 'city', name: 'City', cell: (order: Order) => order.city },
  { id: 'total', name: 'Total', number: true, cell: (order: Order) => order.total },
];

export default function Example() {
  const [hidden, setHidden] = useState(['city']);
  const [isDense, setDense] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ justifySelf: 'end' }}>
        <ViewOptions
          columns={columns}
          hidden={hidden}
          onHidden={setHidden}
          dense={isDense}
          onDense={setDense}
        />
      </div>
      <Table
        label="Orders"
        columns={columns}
        rows={orders}
        idOf={(order) => order.id}
        nameOf={(order) => order.name}
        hidden={hidden}
        dense={isDense}
      />
    </div>
  );
}
