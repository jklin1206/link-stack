import { useState } from 'react';
import { WeekStrip, type DayRoom } from '../ui/WeekStrip';

const days: DayRoom[] = Array.from({ length: 14 }, (_, at) => ({
  day: `2027-01-${String(14 + at).padStart(2, '0')}`,
  ...([3, 10].includes(at) && { room: 'closed' as const }),
  ...(at === 1 && { room: 'full' as const }),
  ...([2, 5].includes(at) && { room: 'few' as const, left: 2 }),
}));

export default function Example() {
  const [day, setDay] = useState('2027-01-14');
  return <WeekStrip days={days} value={day} onChange={setDay} today="2027-01-14" />;
}
