import { useState } from 'react';
import { HoursEditor, type AwayRange } from './HoursEditor';
import type { WorkingHours } from '../day-calendar/DayCalendar';

export default function Example() {
  const [hours, setHours] = useState<WorkingHours>({
    1: [
      ['09:00', '13:00'],
      ['14:00', '18:00'],
    ],
    2: [['09:00', '18:00']],
    3: [['09:00', '18:00']],
    4: [['11:00', '20:00']],
    5: [['09:00', '16:00']],
  });
  const [away, setAway] = useState<AwayRange[]>([
    { from: '2027-02-08', to: '2027-02-12', note: 'Skiing' },
  ]);
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <HoursEditor
        hours={hours}
        today="2027-01-14"
        onHoursChange={setHours}
        away={away}
        onAwayChange={setAway}
        booked={['2027-02-09']}
      />
    </div>
  );
}
