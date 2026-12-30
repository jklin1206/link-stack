import { useState } from 'react';
import { SideMenu } from '../side-menu/SideMenu';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const workspaces = [
  { id: 'meridian', name: 'Meridian Studio', plan: 'Team plan, 12 people' },
  { id: 'osei', name: 'Osei Family Bakery', plan: 'Start plan' },
  { id: 'north', name: 'Northfield Primary School Parents Association', plan: 'Team plan' },
];

export default function Example() {
  const [current, setCurrent] = useState('meridian');
  const [page, setPage] = useState('invoices');
  return (
    <div style={{ width: 240, height: 320 }}>
      <SideMenu
        title="Meridian Billing"
        head={
          <WorkspaceSwitcher
            workspaces={workspaces}
            current={current}
            onSwitch={setCurrent}
            onCreate={() => {}}
          />
        }
        current={page}
        onOpen={setPage}
        groups={[
          {
            items: [
              { id: 'home', label: 'Home', icon: 'home' },
              { id: 'invoices', label: 'Invoices', icon: 'receipt', count: 3 },
              { id: 'customers', label: 'Customers', icon: 'users' },
            ],
          },
        ]}
      />
    </div>
  );
}
