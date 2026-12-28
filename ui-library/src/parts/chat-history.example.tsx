import { useState } from 'react';
import { ChatHistory, type Chat } from '../ui/ChatHistory';

const hour = 3_600_000;
const day = 24 * hour;
const past: Chat[] = [
  { id: 'late', title: 'Late orders this week', at: Date.now(), state: 'waiting' },
  { id: 'gloves', title: 'Glove prices', at: Date.now() - hour, state: 'running' },
  { id: 'stock', title: 'Stock count for Dayton', at: Date.now() - day, pinned: true },
  { id: 'freight', title: 'Freight from Rotterdam', at: Date.now() - day },
  {
    id: 'q4',
    title: 'Q4 spend by supplier, with the freight and the customs fees',
    at: Date.now() - 5 * day,
  },
  { id: 'harbor', title: 'Terms with Harbor Tooling', at: Date.now() - 20 * day },
];

export default function Example() {
  const [chats, setChats] = useState(past);
  const [current, setCurrent] = useState<string | undefined>('late');
  const change = (id: string, patch: Partial<Chat>) =>
    setChats((now) => now.map((chat) => (chat.id === id ? { ...chat, ...patch } : chat)));
  return (
    <div className="part-panel" style={{ height: 460, maxWidth: 280 }}>
      <ChatHistory
        chats={chats}
        current={current}
        onOpen={setCurrent}
        onNew={() => setCurrent(undefined)}
        onRename={(id, title) => change(id, { title })}
        onPin={(id, pinned) => change(id, { pinned })}
        onDelete={(id) => setChats((now) => now.filter((chat) => chat.id !== id))}
      />
    </div>
  );
}

export function NothingYet() {
  return (
    <div className="part-panel" style={{ height: 200, maxWidth: 280 }}>
      <ChatHistory chats={[]} onOpen={() => {}} />
    </div>
  );
}
