import { useState } from 'react';
import { MonthView, type MonthEvent } from '../ui/MonthView';

const events: MonthEvent[] = [
  { id: '1', day: '2027-01-06', title: 'End mills arrive', tone: 'ok' },
  { id: '2', day: '2027-01-14', title: 'Coolant is late', tone: 'bad' },
  { id: '3', day: '2027-01-14', title: 'Pay Harbor $1,556', tone: 'you' },
  { id: '4', day: '2027-01-14', title: 'Kestrel visits', tone: 'plain' },
  { id: '5', day: '2027-01-14', title: 'Gloves arrive', tone: 'busy' },
  { id: '6', day: '2027-01-28', title: 'Stock count', tone: 'plain' },
];

export default function Example() {
  const [month, setMonth] = useState('2027-01-01');
  const [open, setOpen] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <MonthView
        month={month}
        onMonth={setMonth}
        events={events}
        today="2027-01-14"
        onOpen={(id) => setOpen(events.find((event) => event.id === id)?.title ?? '')}
      />
      {open && <p role="status">Open: {open}</p>}
    </div>
  );
}
