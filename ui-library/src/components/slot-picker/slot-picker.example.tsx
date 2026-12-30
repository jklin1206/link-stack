import { useState } from 'react';
import { SlotPicker } from './SlotPicker';
import type { DayRoom } from '../week-strip/WeekStrip';

const days: DayRoom[] = [
  { day: '2027-01-14' },
  { day: '2027-01-15', room: 'few', left: 2 },
  { day: '2027-01-16', room: 'full' },
  { day: '2027-01-17', room: 'closed' },
  { day: '2027-01-18' },
  { day: '2027-01-19' },
  { day: '2027-01-20' },
];
const times = [
  '09:00',
  '09:30',
  '10:00',
  '11:15',
  '12:00',
  '13:30',
  '14:00',
  '15:45',
  '17:30',
  '18:00',
];

export default function Example() {
  const [day, setDay] = useState('2027-01-14');
  const [time, setTime] = useState<string>();
  const [zone, setZone] = useState('Europe/Berlin');
  const slots =
    day === '2027-01-16'
      ? []
      : (day === '2027-01-15' ? times.slice(4, 6) : times).map((each) => ({
          time: each,
          ...(each === '10:00' && { taken: true, why: 'Staff meeting' }),
          ...(each === '18:00' && { outside: true }),
        }));
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <SlotPicker
        days={days}
        today="2027-01-14"
        day={day}
        onDayChange={(next) => {
          setDay(next);
          setTime(undefined);
        }}
        slots={slots}
        value={time}
        onChange={setTime}
        timeZone={zone}
        timeZones={['Europe/Berlin', 'Europe/London', 'America/New_York']}
        onTimeZoneChange={setZone}
        onWaitlist={() => {}}
      />
    </div>
  );
}
