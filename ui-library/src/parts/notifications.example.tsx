import { useState } from 'react';
import { Notifications } from '../ui/Notifications';

export default function Example() {
  const [read, setRead] = useState<string[]>([]);
  const items = [
    { id: '1', who: 'Noor Haddad', text: 'Noor answered your idea.', time: '2 hours ago' },
    { id: '2', who: 'Marta Lind', text: 'Marta replied to your comment.', time: 'Yesterday' },
    { id: '3', who: 'Fieldwise', text: 'An idea you follow has shipped.', time: 'Monday' },
  ];
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <Notifications
        items={items.map((item) => ({
          ...item,
          unread: item.id !== '3' && !read.includes(item.id),
        }))}
        onOpen={(id) => setRead([...read, id])}
        onReadAll={() => setRead(items.map((item) => item.id))}
      />
    </div>
  );
}
