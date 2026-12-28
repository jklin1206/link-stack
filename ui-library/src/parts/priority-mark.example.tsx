import { useState } from 'react';
import { priorities, PriorityMark, PriorityMenu, type Priority } from '../ui/PriorityMark';

export default function Example() {
  const [priority, setPriority] = useState<Priority>('high');
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <PriorityMenu value={priority} onChange={setPriority} />
      {priorities.map((each) => (
        <PriorityMark key={each} priority={each} words />
      ))}
    </div>
  );
}
