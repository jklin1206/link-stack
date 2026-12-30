import { useState } from 'react';
import { AssignMenu } from '../assign-menu/AssignMenu';
import { DescriptionList } from '../description-list/DescriptionList';
import { Notice } from '../notice/Notice';
import { ReviewScreen } from './ReviewScreen';
import { Table } from '../table/Table';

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
  { id: 'INV-2207', supplier: 'Harbor Tooling', total: '$1,556', order: '$1,520', off: true },
  { id: 'INV-0412', supplier: 'Kestrel Supply', total: '$834', order: '$834', off: false },
  { id: 'INV-8821', supplier: 'Northline Safety', total: '$540', order: '$540', off: false },
];

export default function Example() {
  const [current, setCurrent] = useState('INV-2207');
  const [answers, setAnswers] = useState<Record<string, 'approved' | 'rejected' | undefined>>({});
  const [owners, setOwners] = useState<Record<string, string | undefined>>({});
  const give = (answer: 'approved' | 'rejected') => (id: string) => {
    setAnswers((now) => ({ ...now, [id]: answer }));
    const next = invoices.find((invoice) => invoice.id !== id && !answers[invoice.id]);
    if (next) setCurrent(next.id);
  };
  return (
    <ReviewScreen
      menu={menu}
      title="Check invoices"
      current={current}
      onMove={setCurrent}
      onApprove={give('approved')}
      onReject={give('rejected')}
      onUndo={(id) => setAnswers((now) => ({ ...now, [id]: undefined }))}
      items={invoices.map((invoice) => ({
        id: invoice.id,
        tools: (
          <AssignMenu
            label="Checker"
            value={owners[invoice.id]}
            onChange={(owner) => setOwners((old) => ({ ...old, [invoice.id]: owner }))}
            people={[
              { id: 'dana', name: 'Dana Reyes' },
              { id: 'noor', name: 'Noor Haddad' },
            ]}
          />
        ),
        approval: {
          title: `Pay ${invoice.supplier} ${invoice.total}`,
          approveLabel: 'Pay',
          answer: answers[invoice.id],
          facts: [
            { name: 'Invoice', value: invoice.id },
            { name: 'Order said', value: invoice.order },
            { name: 'Pay sends', value: `1 payment of ${invoice.total}, on Jan 21` },
            { name: 'To', value: `${invoice.supplier}, the account ending 4410` },
          ],
        },
        proof: (
          <div style={{ display: 'grid', gap: 16 }}>
            {invoice.off && (
              <Notice tone="you" title="Freight is $36 more than the order.">
                The other lines match.
              </Notice>
            )}
            <Table
              label="Lines"
              idOf={(line) => line.name}
              nameOf={(line) => line.name}
              rows={[
                { name: 'Goods', order: invoice.order, invoice: invoice.order },
                { name: 'Freight', order: '$0', invoice: invoice.off ? '$36' : '$0' },
                { name: 'Total', order: invoice.order, invoice: invoice.total },
              ]}
              columns={[
                { id: 'name', name: 'Line', cell: (line) => line.name },
                { id: 'order', name: 'Order', number: true, cell: (line) => line.order },
                { id: 'invoice', name: 'Invoice', number: true, cell: (line) => line.invoice },
              ]}
            />
            <DescriptionList
              items={[
                { name: 'Received', value: 'Jan 12, by email' },
                { name: 'Goods arrived', value: 'Jan 11, all 40' },
                { name: 'Account', value: 'The same as last time' },
              ]}
            />
          </div>
        ),
      }))}
    />
  );
}
