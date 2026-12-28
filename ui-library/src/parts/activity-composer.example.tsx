import { useState } from 'react';
import { ActivityComposer } from '../ui/ActivityComposer';

export default function Example() {
  const [last, setLast] = useState('');
  return (
    <div style={{ display: 'grid', gap: 8, width: '100%' }}>
      <ActivityComposer
        now="2027-01-13T10:00"
        recipients={['Maya Okafor']}
        onAdd={(activity) => setLast(`Added: ${activity.kind} ${activity.title ?? activity.text}`)}
      />
      {last && <p role="status">{last}</p>}
    </div>
  );
}
