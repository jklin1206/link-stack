import { useState } from 'react';
import { PublicFrame } from '../public-frame/PublicFrame';
import { RoadmapScreen, type RoadmapColumn } from './RoadmapScreen';
import { Button } from '../../base/Controls';

const start: RoadmapColumn[] = [
  {
    id: 'planned',
    label: 'Planned',
    tone: 'busy',
    line: 'Decided, not started.',
    items: [
      {
        id: 'sms',
        title: 'Text the customer before the technician arrives',
        votes: 163,
        comments: 12,
        expected: 'Expected April',
      },
      {
        id: 'quotes',
        title: 'Turn a visit report into a quote',
        votes: 127,
        comments: 9,
        expected: 'Expected May',
      },
      { id: 'xero', title: 'Send paid invoices to Xero', votes: 52, comments: 11 },
    ],
  },
  {
    id: 'doing',
    label: 'In progress',
    tone: 'you',
    line: 'Being built now.',
    items: [
      {
        id: 'offline',
        title: 'Work offline on site',
        votes: 214,
        voted: true,
        comments: 18,
        expected: 'Expected February',
      },
      {
        id: 'parts',
        title: 'Scan a part to add it to a visit',
        votes: 88,
        comments: 5,
        expected: 'Expected January',
      },
    ],
  },
  {
    id: 'shipped',
    label: 'Shipped',
    tone: 'ok',
    line: 'In the app today.',
    items: [
      {
        id: 'repeat',
        title: 'Visits that repeat every quarter',
        votes: 118,
        comments: 24,
        expected: 'Shipped Dec 9',
      },
      {
        id: 'sign',
        title: 'Customer signs on the phone screen',
        votes: 69,
        comments: 4,
        expected: 'Shipped Nov 18',
      },
    ],
  },
];

export default function Example() {
  const [columns, setColumns] = useState(start);
  const [place, setPlace] = useState('roadmap');
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'roadmap', label: 'Roadmap' },
        { id: 'changelog', label: 'Changelog' },
      ]}
      current={place}
      onOpen={setPlace}
      accent="#0b6e4f"
    >
      <RoadmapScreen
        line="What the team is building, and when to expect it."
        columns={columns}
        onOpen={() => {}}
        onVote={(id, voted) =>
          setColumns((all) =>
            all.map((column) => ({
              ...column,
              items: column.items.map((item) =>
                item.id === id ? { ...item, voted, votes: item.votes + (voted ? 1 : -1) } : item,
              ),
            })),
          )
        }
      />
    </PublicFrame>
  );
}

/** The team ships one: the card lands in its new column, and the counts follow. */
export function Shipping() {
  const [columns, setColumns] = useState(start);
  const [planned, doing, shipped] = columns as [RoadmapColumn, RoadmapColumn, RoadmapColumn];
  const next = doing.items[0];
  return (
    <div style={{ display: 'grid', gap: 16, width: '100%' }}>
      <Button
        quiet
        reason={next ? undefined : 'Nothing is in progress'}
        onClick={() =>
          next &&
          setColumns([
            planned,
            { ...doing, items: doing.items.slice(1) },
            { ...shipped, items: [{ ...next, expected: 'Shipped today' }, ...shipped.items] },
          ])
        }
      >
        Ship the next one
      </Button>
      <RoadmapScreen columns={columns} onOpen={() => {}} onVote={() => {}} />
    </div>
  );
}
