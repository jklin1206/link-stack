import { useState } from 'react';
import { Schedule, type ScheduleValue } from '../ui/Schedule';

export default function Example() {
  const [value, setValue] = useState<ScheduleValue>({ every: 'week', days: [1, 4], time: '08:00' });
  return <Schedule title="Check stock" value={value} onSave={setValue} />;
}
