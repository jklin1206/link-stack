import { useState } from 'react';
import { QueueScreen } from '../ui/QueueScreen';

const menu = {
  title: 'Harbor Tooling',
  current: 'invoices',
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

const invoices = [
  {
    id: '1',
    name: 'Harbor Tooling, INV-2207',
    value: '$1,520.00',
    site: 'dayton',
    due: 'Due today',
  },
  { id: '2', name: 'Kestrel Supply, INV-0412', value: '$834.50', site: 'reno', due: 'Due Jan 16' },
  {
    id: '3',
    name: 'Northline Safety, INV-8821',
    value: '$540.00',
    site: 'dayton',
    due: 'Due Jan 18',
  },
  {
    id: '4',
    name: 'Hallam Industrial, INV-3305',
    value: '$2,115.00',
    site: 'tulsa',
    due: 'Due Jan 21',
  },
  { id: '5', name: 'Pike & Sons, INV-0099', value: '$360.00', site: 'reno', due: 'Due Jan 22' },
];

export default function Example() {
  const [approved, setApproved] = useState(['5']);
  const [values, setValues] = useState<Record<string, string[]>>({});
  const [text, setText] = useState('');
  const shown = invoices.filter(
    (invoice) =>
      (!values.site || values.site.includes(invoice.site)) &&
      invoice.name.toLowerCase().includes(text.toLowerCase()),
  );
  const waiting = shown
    .filter(({ id }) => !approved.includes(id))
    .map(({ id, name, value, due }) => ({
      id,
      name,
      value,
      status: due,
      tone: due === 'Due today' ? ('bad' as const) : ('you' as const),
      action: { label: 'Approve' },
    }));
  const done = shown
    .filter(({ id }) => approved.includes(id))
    .map(({ id, name, value }) => ({
      id,
      name,
      value,
      status: 'Approved',
      tone: 'ok' as const,
      action: { label: 'Undo', quiet: true },
    }));
  return (
    <QueueScreen
      menu={menu}
      title="Invoices"
      effect={`Approve pays that supplier on the due date. One payment for each press, ${waiting.length} wait.`}
      tabs={[
        {
          id: 'open',
          label: 'Open',
          count: waiting.length,
          groups: [
            { name: 'Your move', items: waiting },
            { name: 'Approved today', items: done },
          ],
        },
        { id: 'paid', label: 'Paid', groups: [] },
      ]}
      filters={{
        search: { value: text, onChange: setText, placeholder: 'Search invoices' },
        values,
        onChange: setValues,
        count: shown.length,
        filters: [
          {
            id: 'site',
            name: 'Site',
            options: [
              { value: 'dayton', label: 'Dayton' },
              { value: 'reno', label: 'Reno' },
              { value: 'tulsa', label: 'Tulsa' },
            ],
          },
        ],
      }}
      onAction={(id) =>
        setApproved((ids) =>
          ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
        )
      }
      onOpen={() => {}}
      empty="No invoices here."
    />
  );
}
