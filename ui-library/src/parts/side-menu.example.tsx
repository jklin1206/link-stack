import { useState } from 'react';
import { SideMenu } from '../ui/SideMenu';

export default function Example() {
  const [page, setPage] = useState('orders');
  return (
    <div style={{ width: 230, height: 330 }}>
      <SideMenu
        title="Harbor Tooling"
        current={page}
        onOpen={setPage}
        groups={[
          {
            items: [
              { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 4 },
              { id: 'orders', label: 'Orders', icon: 'package' },
              { id: 'suppliers', label: 'Suppliers', icon: 'truck' },
            ],
          },
          {
            name: 'Agents',
            items: [
              { id: 'buyer', label: 'Buying', icon: 'agent', busy: true },
              { id: 'invoices', label: 'Invoices', icon: 'agent' },
            ],
          },
        ]}
        foot="Dana Reyes"
      />
    </div>
  );
}
