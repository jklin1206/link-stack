import { useState } from 'react';
import { SnoozeMenu } from '../ui/SnoozeMenu';

export default function Example() {
  const [until, setUntil] = useState<Date>();
  return (
    <SnoozeMenu
      now="2027-01-13T10:00"
      value={until}
      onSnooze={setUntil}
      onWake={() => setUntil(undefined)}
    />
  );
}
