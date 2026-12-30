import { useState } from 'react';
import { Button } from '../../base/Controls';
import { DescriptionList } from '../description-list/DescriptionList';
import { Drawer } from './Drawer';

const facts = [
  { name: 'Supplier', value: 'Harbor Tooling' },
  { name: 'Total', value: '$1,520' },
  { name: 'Due', value: 'Jan 21' },
  { name: 'Ordered by', value: 'Dana Reyes' },
];

export default function Example() {
  return (
    <Drawer
      trigger={<Button quiet>Open Order 4021</Button>}
      title="Order 4021"
      actions={<Button>Send order</Button>}
    >
      <DescriptionList items={facts} />
    </Drawer>
  );
}

export function FromTheBottom() {
  return (
    <Drawer side="bottom" trigger={<Button quiet>Open on a phone</Button>} title="Order 4021">
      <DescriptionList items={facts} />
    </Drawer>
  );
}

const orders = ['Order 4021', 'Order 4022', 'Order 4023'];

export function BesideTheList() {
  const [at, setAt] = useState(0);
  return (
    <>
      {orders.map((order, index) => (
        <Button key={order} quiet onClick={() => setAt(index + 1)}>
          {order}
        </Button>
      ))}
      <Drawer
        beside
        open={at > 0}
        onOpenChange={(open) => !open && setAt(0)}
        title={orders[Math.max(0, at - 1)] ?? ''}
        place={{ at: Math.max(1, at), total: orders.length, onMove: setAt }}
      >
        <DescriptionList items={facts} />
      </Drawer>
    </>
  );
}
