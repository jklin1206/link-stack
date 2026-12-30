import { useState } from 'react';
import { AgentPanel } from './AgentPanel';
import type { Turn } from '../conversation/Conversation';
import { IconButton } from '../icon-button/IconButton';
import { Thinking } from '../thinking/Thinking';

export default function Example() {
  const [turns, setTurns] = useState<Turn[]>([
    { id: 'a', from: 'person', content: 'Is this price normal?' },
    { id: 'b', from: 'agent', content: 'It is 9% above what you paid in October.' },
  ]);
  const [isWorking, setWorking] = useState(false);
  const say = (from: Turn['from'], content: string) =>
    setTurns((now) => [...now, { id: String(now.length), from, content }]);
  return (
    <div style={{ width: '100%', height: 420 }}>
      <AgentPanel
        actions={<IconButton icon="add" label="New chat" onClick={() => setTurns([])} />}
        turns={turns}
        empty="Ask anything about this order."
        working={isWorking && <Thinking>Looking at old orders</Thinking>}
        message={{
          placeholder: 'Ask about this order',
          about: 'Order 4021',
          onSend: (text) => {
            say('person', text);
            setWorking(true);
            setTimeout(() => {
              setWorking(false);
              say('agent', 'Kestrel sells the same for $36 less.');
            }, 1400);
          },
        }}
      />
    </div>
  );
}
