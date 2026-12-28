import { useState } from 'react';
import { NotificationList } from '../ui/NotificationList';

export default function Example() {
  const [read, setRead] = useState<string[]>([]);
  const items = [
    { id: '1', who: 'Agent', agent: true, text: 'Order 4021 needs a carrier.', time: '5 min ago' },
    { id: '2', who: 'Lee Park', text: 'Lee asked you about the gloves.', time: '1 hour ago' },
    { id: '3', who: 'Kestrel Supply', text: 'Kestrel sent new prices.', time: 'Monday' },
  ];
  return (
    <NotificationList
      items={items.map((item) => ({ ...item, unread: item.id !== '3' && !read.includes(item.id) }))}
      onOpen={(id) => setRead([...read, id])}
      onReadAll={() => setRead(items.map((item) => item.id))}
    />
  );
}
