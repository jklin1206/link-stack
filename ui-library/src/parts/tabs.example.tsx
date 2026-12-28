import { useState } from 'react';
import { Tabs } from '../ui/Tabs';

export default function Example() {
  const [tab, setTab] = useState('lines');
  return (
    <Tabs
      label="Order 4021"
      value={tab}
      onChange={setTab}
      tabs={[
        { id: 'lines', label: 'Lines', count: 4, content: 'Four lines, $1,520 in all.' },
        { id: 'files', label: 'Files', count: 2, content: 'A quote and a drawing.' },
        { id: 'history', label: 'History', content: 'Dana made it on Jan 12.' },
      ]}
    />
  );
}
