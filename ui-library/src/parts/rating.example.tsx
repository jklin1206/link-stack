import { useState } from 'react';
import { Rating } from '../ui/Rating';

export default function Example() {
  const [given, setGiven] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
      <Rating value={4.6} count={212} />
      <Rating label="How was your visit?" size="large" value={given} onChange={setGiven} />
    </div>
  );
}
