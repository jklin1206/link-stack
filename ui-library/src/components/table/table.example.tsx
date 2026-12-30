import { useState } from 'react';
import { Tag, type Tone } from '../../base/Controls';
import { Table, type TableColumn } from './Table';

type Order = {
  id: string;
  name: string;
  supplier: string;
  state: string;
  tone: Tone;
  total?: number;
};

const orders: Order[] = [
  { id: '4021', name: 'End mills', supplier: 'Harbor', state: 'Late', tone: 'bad', total: 1520 },
  { id: '4022', name: 'Gloves', supplier: 'Northline', state: 'Sent', tone: 'ok', total: 540 },
  { id: '4023', name: 'Coolant', supplier: 'Kestrel', state: 'Ready', tone: 'you', total: 834 },
  { id: '4024', name: 'Pallet wrap', supplier: 'Hallam', state: 'Sent', tone: 'ok', total: 360 },
];
const columns: TableColumn<Order>[] = [
  { id: 'name', name: 'Order', cell: (order) => order.name, sort: (order) => order.name },
  { id: 'supplier', name: 'Supplier', extra: true, cell: (order) => order.supplier },
  { id: 'state', name: 'State', cell: (order) => <Tag tone={order.tone}>{order.state}</Tag> },
  {
    id: 'total',
    name: 'Total',
    kind: 'money',
    cell: (order) => order.total,
    sort: (order) => order.total,
  },
];
const about = {
  label: 'Orders',
  columns,
  idOf: (order: Order) => order.id,
  nameOf: (order: Order) => order.name,
};

export default function Example() {
  const [chosen, setChosen] = useState(['4022']);
  return <Table {...about} rows={orders} chosen={chosen} onChoose={setChosen} />;
}

export function RowsThatOpen() {
  const [opened, setOpened] = useState('');
  return (
    <>
      <Table {...about} rows={orders.slice(0, 3)} onOpen={setOpened} />
      {opened && <p>Order {opened} opens on its own page.</p>}
    </>
  );
}

const parts = Array.from({ length: 24 }, (_, at) => ({
  id: `P-${1000 + at * 37}`,
  name: ['End mill', 'Drill bit', 'Coolant', 'Glove', 'Pallet wrap', 'Insert'][at % 6]!,
  supplier: ['Harbor', 'Northline', 'Kestrel', 'Hallam'][(at * 3) % 4]!,
  stock: (at * 137) % 900,
  price: at % 7 === 3 ? undefined : 4 + ((at * 53) % 190),
  site: ['Dayton', 'Reno', 'Tulsa'][at % 3]!,
}));

export function StaysInView() {
  return (
    <Table
      tall
      label="Parts"
      rows={parts}
      idOf={(part) => part.id}
      nameOf={(part) => `${part.name} ${part.id}`}
      columns={[
        { id: 'id', name: 'Number', cell: (part) => part.id, sort: (part) => part.id },
        { id: 'name', name: 'Part', cell: (part) => part.name, sort: (part) => part.name },
        { id: 'supplier', name: 'Supplier', cell: (part) => part.supplier },
        { id: 'site', name: 'Site', cell: (part) => part.site, sort: (part) => part.site },
        {
          id: 'stock',
          name: 'In stock',
          kind: 'number',
          cell: (part) => part.stock,
          sort: (part) => part.stock,
        },
        {
          id: 'price',
          name: 'Price',
          kind: 'money',
          cell: (part) => part.price,
          sort: (part) => part.price,
        },
      ]}
    />
  );
}

export function Loading() {
  return <Table {...about} rows={[]} loading />;
}

export function Empty() {
  return <Table {...about} rows={[]} empty="No orders yet." />;
}

export function CouldNotLoad() {
  return (
    <Table
      {...about}
      rows={[]}
      problem={{
        text: 'The orders did not load.',
        onRetry: () => new Promise((done) => setTimeout(done, 600)),
      }}
    />
  );
}
