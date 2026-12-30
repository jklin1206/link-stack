import { useState } from 'react';
import { DescriptionList } from '../description-list/DescriptionList';
import { RelatedList } from '../related-list/RelatedList';
import { SplitView } from './SplitView';
import { Tag } from '../../base/Controls';
import { Timeline } from '../timeline/Timeline';

const orders = [
  {
    id: '18',
    name: 'Loaf order 18',
    customer: 'Harbor Café',
    due: 'Today, 7:00',
    parts: [
      { name: 'Sourdough', value: '24 loaves' },
      { name: 'Rye', value: '12 loaves' },
      { name: 'Total', value: '$186' },
    ],
    links: [
      { id: 'i', name: 'Invoice 2207', line: 'Not paid', icon: 'file' as const },
      { id: 's', name: 'Standing order', line: 'Every Thursday', icon: 'retry' as const },
    ],
    history: [
      { id: '2', title: 'Baked and packed', time: 'Today, 5:40' },
      { id: '1', title: 'Ordered by Maya Okafor', time: 'Jan 12' },
    ],
  },
  {
    id: '19',
    name: 'Cake order 19',
    customer: 'Town Library',
    due: 'Saturday',
    parts: [
      { name: 'Lemon cake', value: '2 cakes' },
      { name: 'Total', value: '$64' },
    ],
    links: [{ id: 'i', name: 'Invoice 2208', line: 'Paid', icon: 'file' as const }],
    history: [{ id: '1', title: 'Ordered at the counter', time: 'Jan 13' }],
  },
  {
    id: '20',
    name: 'Bun order 20',
    customer: 'Garden School',
    due: 'Monday',
    parts: [
      { name: 'Cardamom buns', value: '60 buns' },
      { name: 'Total', value: '$150' },
    ],
    links: [{ id: 's', name: 'Standing order', line: 'Every Monday', icon: 'retry' as const }],
    history: [{ id: '1', title: 'Ordered by Theo Marsh', time: 'Jan 14' }],
  },
];

export default function Example() {
  const [open, setOpen] = useState('18');
  const order = orders.find((each) => each.id === open)!;
  return (
    <div style={{ width: '100%', height: 420 }}>
      <SplitView
        label="Orders and detail"
        remember="example files"
        size={45}
        place={open}
        start={
          <div style={{ padding: '8px 16px' }}>
            <RelatedList
              title="Orders"
              most={8}
              current={open}
              items={orders.map((each) => ({
                id: each.id,
                name: each.name,
                line: each.customer,
                end: each.due,
                icon: 'package' as const,
                onOpen: () => setOpen(each.id),
              }))}
            />
          </div>
        }
        end={
          <div style={{ display: 'grid', gap: 20, padding: '8px 16px' }}>
            <div>
              <h2 style={{ fontSize: 16 }}>{order.name}</h2>
              <Tag>{order.due}</Tag>
            </div>
            <DescriptionList items={order.parts} />
            <RelatedList
              title="Belongs to it"
              items={order.links.map((link) => ({ ...link, onOpen: () => {} }))}
            />
            <Timeline events={order.history} />
          </div>
        }
      />
    </div>
  );
}
