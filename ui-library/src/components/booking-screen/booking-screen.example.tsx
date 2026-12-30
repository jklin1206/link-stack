import { useState } from 'react';
import { BookingScreen, type BookingChoice } from './BookingScreen';
import type { DayRoom } from '../week-strip/WeekStrip';

const services = [
  {
    id: 'cut',
    name: 'Cut and finish',
    minutes: 60,
    price: 68,
    line: 'Wash, cut and blow-dry.',
    rating: 4.8,
    reviews: 212,
  },
  {
    id: 'color',
    name: 'Full color',
    minutes: 120,
    price: 110,
    line: 'One color from root to end.',
  },
  { id: 'beard', name: 'Beard trim', minutes: 30, price: 28, line: 'Shape, trim and hot towel.' },
];
const people = [
  { id: 'ana', name: 'Ana Duarte', line: 'Color and long hair' },
  { id: 'sam', name: 'Sam Weil', line: 'Short cuts and beards' },
];
const days: DayRoom[] = [
  { day: '2027-01-14', room: 'few', left: 2 },
  { day: '2027-01-15' },
  { day: '2027-01-16', room: 'full' },
  { day: '2027-01-17', room: 'closed' },
  { day: '2027-01-18' },
  { day: '2027-01-19' },
  { day: '2027-01-20' },
];

export default function Example() {
  const [choice, setChoice] = useState<BookingChoice>();
  const times =
    choice?.day === '2027-01-14'
      ? ['16:00', '16:45']
      : ['09:00', '10:30', '11:15', '13:00', '14:30', '16:00', '17:30'];
  return (
    <div style={{ width: '100%', height: 'min(720px, calc(100dvh - 40px))' }}>
      <BookingScreen
        services={services}
        people={people}
        days={days}
        slots={choice?.day ? times.map((time) => ({ time })) : undefined}
        onChoice={setChoice}
        onBook={() => {}}
        onWaitlist={() => {}}
        timeZone="Europe/Berlin"
      />
    </div>
  );
}
