import { useState } from 'react';
import { SortList } from '../ui/SortList';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));

export default function Example() {
  const [items, setItems] = useState([
    { id: 'harbor', label: 'Harbor Tooling', line: 'Ships in 2 days' },
    { id: 'kestrel', label: 'Kestrel Supply', line: 'Cheapest' },
    { id: 'hallam', label: 'Hallam Industrial', line: 'Ships in 5 days' },
    { id: 'pike', label: 'Pike & Sons' },
  ]);
  return (
    <SortList
      label="Ask these suppliers in order"
      items={items}
      onMove={async (ids) => {
        await wait();
        setItems((old) => ids.flatMap((id) => old.find((item) => item.id === id) ?? []));
      }}
    />
  );
}
