import { useState } from 'react';
import { WhatsNew, type NewsItem } from '../ui/WhatsNew';

const news: NewsItem[] = [
  {
    id: '1',
    title: 'Visits can repeat every quarter',
    text: 'Set a check once and the next one books itself.',
    date: '2026-12-09',
    type: 'New',
  },
  { id: '2', title: 'The day view opens twice as fast', date: '2026-12-01', type: 'Better' },
  { id: '3', title: 'Customers sign on the phone', date: '2026-11-18', type: 'New' },
];

export default function Example() {
  const [seen, setSeen] = useState(false);
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <WhatsNew
        place="button"
        news={news.map((item, at) => ({ ...item, unread: !seen && at === 0 }))}
        onSeen={() => setSeen(true)}
        onOpen={() => {}}
        onFeedback={() => new Promise((done) => setTimeout(done, 300))}
      />
    </div>
  );
}

export function Embedded() {
  return (
    <div style={{ width: '100%', maxWidth: 360, minWidth: 0, height: 440 }}>
      <WhatsNew place="inline" news={news} onOpen={() => {}} onFeedback={() => {}} />
    </div>
  );
}
