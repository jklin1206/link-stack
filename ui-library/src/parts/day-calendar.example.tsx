import { useState } from 'react';
import { DayCalendar, type CalendarEvent, type CalendarPerson } from '../ui/DayCalendar';

const week = Object.fromEntries(
  [1, 2, 3, 4, 5].map((day) => [
    day,
    [
      ['09:00', '13:00'],
      ['13:30', '18:00'],
    ],
  ]),
) as CalendarPerson['hours'];

const people: CalendarPerson[] = [
  { id: 'ana', name: 'Ana Duarte', hours: week! },
  { id: 'ivo', name: 'Ivo Marsh', hours: week! },
  { id: 'sam', name: 'Sam Weil', hours: week! },
];

const visit = (
  id: string,
  person: string,
  day: string,
  start: string,
  minutes: number,
  title: string,
  line: string,
  more: Partial<CalendarEvent> = {},
): CalendarEvent => ({ id, person, day, start, minutes, title, line, ...more });

const start = [
  visit('1', 'ana', '2027-01-14', '09:00', 60, 'Maya Lindqvist', 'Cut and finish', {
    status: 'done',
  }),
  visit('2', 'ana', '2027-01-14', '10:30', 120, 'Priya Raman', 'Full color', {
    status: 'arrived',
    tone: 5,
    before: 15,
    after: 15,
  }),
  visit('3', 'ana', '2027-01-14', '14:00', 45, 'George Hall', 'Cut'),
  visit('4', 'ivo', '2027-01-14', '09:30', 45, 'Tom Okafor', 'Cut', { status: 'done' }),
  visit('5', 'ivo', '2027-01-14', '11:00', 60, 'Lena Fischer', 'Cut and finish'),
  visit('6', 'ivo', '2027-01-14', '11:30', 30, 'Walk-in', 'Fringe'),
  visit('7', 'ivo', '2027-01-14', '15:00', 90, 'Noor Haddad', 'Highlights', { tone: 5 }),
  visit('8', 'sam', '2027-01-14', '10:00', 30, 'Ben Carter', 'Beard', { status: 'missed' }),
  visit('9', 'sam', '2027-01-14', '12:00', 45, 'Ida Berg', 'Cut', { status: 'cancelled' }),
  visit('10', 'ana', '2027-01-15', '09:30', 90, 'Elif Demir', 'Color', { tone: 5 }),
  visit('11', 'ana', '2027-01-12', '11:00', 60, 'Jonas Kern', 'Cut and finish'),
];

export default function Example() {
  const [events, setEvents] = useState(start);
  const [day, setDay] = useState('2027-01-14');
  return (
    <div style={{ height: 'min(680px, calc(100dvh - 100px))', width: '100%' }}>
      <DayCalendar
        label="Salon schedule"
        people={people}
        events={events}
        day={day}
        onDayChange={setDay}
        now={new Date(2027, 0, 14, 11, 10)}
        from="08:00"
        to="19:00"
        timeOff={[
          { person: 'sam', day: '2027-01-14', from: '14:00', to: '18:00', label: 'Training' },
        ]}
        onOpen={() => {}}
        onAdd={(slot) =>
          setEvents((all) => [...all, { id: `new-${all.length}`, title: 'New visit', ...slot }])
        }
        onMove={(id, to) =>
          setEvents((all) => all.map((each) => (each.id === id ? { ...each, ...to } : each)))
        }
      />
    </div>
  );
}
