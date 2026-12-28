import { useState } from 'react';
import { DayPicker } from '../ui/DayPicker';

export default function Example() {
  const [days, setDays] = useState([1, 4]);
  return <DayPicker label="Order on" days={days} onChange={setDays} />;
}
