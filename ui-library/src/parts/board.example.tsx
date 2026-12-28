import { useState } from 'react';
import { Board, type BoardCard } from '../ui/Board';

const columns = [
  { id: 'lead', name: 'Lead' },
  { id: 'quoted', name: 'Quoted' },
  { id: 'agreed', name: 'Agreed', limit: 2 },
  { id: 'booked', name: 'Booked' },
];

const start: BoardCard[] = [
  {
    id: '1',
    column: 'lead',
    title: 'Kitchen refit',
    line: 'Maya Lindqvist',
    amount: 18400,
    owner: 'Dana Reyes',
    age: 2,
  },
  {
    id: '2',
    column: 'lead',
    title: 'Garden studio',
    line: 'Tom Okafor',
    amount: 32000,
    owner: 'Ivo Marsh',
    age: 11,
  },
  {
    id: '3',
    column: 'lead',
    title: 'Loft windows',
    line: 'Priya Raman',
    amount: 7600,
    owner: 'Dana Reyes',
    age: 1,
  },
  {
    id: '4',
    column: 'quoted',
    title: 'Bathroom, two floors',
    line: 'Halden Homes',
    amount: 24800,
    owner: 'Ivo Marsh',
    due: '2027-01-08',
  },
  {
    id: '5',
    column: 'quoted',
    title: 'Oak stairs',
    line: 'Ana Duarte',
    amount: 9200,
    owner: 'Sam Weil',
    due: '2027-01-21',
  },
  {
    id: '6',
    column: 'agreed',
    title: 'Office partitions',
    line: 'Northline Safety',
    amount: 41500,
    owner: 'Sam Weil',
    due: '2027-01-14',
  },
  {
    id: '7',
    column: 'booked',
    title: 'Porch repair',
    line: 'George Hall',
    amount: 3150,
    owner: 'Dana Reyes',
  },
];

export default function Example() {
  const [cards, setCards] = useState(start);
  return (
    <div style={{ height: 'min(640px, calc(100dvh - 120px))', width: '100%' }}>
      <Board
        label="Jobs by stage"
        columns={columns}
        cards={cards}
        today="2027-01-14"
        staleAfter={7}
        targets={[
          { id: 'won', name: 'Won', tone: 'ok' },
          {
            id: 'lost',
            name: 'Lost',
            tone: 'bad',
            ask: { label: 'Why was it lost?', options: ['Price', 'Timing', 'Chose another firm'] },
          },
        ]}
        onOpen={() => {}}
        onAdd={(column) =>
          setCards((now) => [
            ...now,
            { id: String(now.length + 1), column, title: 'New job', amount: 0 },
          ])
        }
        onMove={(id, column, { index }) =>
          setCards((now) => {
            const card = now.find((each) => each.id === id)!;
            const rest = now.filter((each) => each.id !== id);
            if (column === 'won' || column === 'lost') return rest;
            const before = rest.filter((each) => each.column === column)[index];
            const at = before ? rest.indexOf(before) : rest.length;
            return [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
          })
        }
      />
    </div>
  );
}
