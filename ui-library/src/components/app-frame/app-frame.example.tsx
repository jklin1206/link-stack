import { AppFrame } from './AppFrame';
import { EmptyState } from '../empty-state/EmptyState';
import { TopBar } from '../top-bar/TopBar';

const menu = {
  title: 'Harbor Tooling',
  current: 'orders',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
        { id: 'returns', label: 'Returns', icon: 'undo' as const, count: 1, urgent: true },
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

export default function Example() {
  return (
    <div style={{ width: '100%', height: 440 }}>
      <AppFrame menu={menu} tabs={['home', 'inbox', 'orders']}>
        <TopBar title="Orders" />
        <EmptyState icon="package" title="Your page goes here" />
      </AppFrame>
    </div>
  );
}
