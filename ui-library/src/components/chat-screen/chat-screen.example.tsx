import { useRef, useState } from 'react';
import { Answer } from '../answer/Answer';
import { Approval } from '../approval/Approval';
import type { Chat as PastChat } from '../chat-history/ChatHistory';
import { ChatScreen } from './ChatScreen';
import type { Turn } from '../conversation/Conversation';
import { Markdown } from '../markdown/Markdown';
import type { MessageAttachment } from '../message/Message';
import { Thinking } from '../thinking/Thinking';
import { ToolCalls } from '../tool-call/ToolCall';

const hour = 3_600_000;
const day = 24 * hour;
const today = Date.now();
const menu = {
  title: 'Harbor Tooling',
  current: 'agents',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'agents', label: 'Assistant', icon: 'chat' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'approvals', label: 'Approvals', icon: 'check' as const, count: 1 },
        { id: 'usage', label: 'Usage', icon: 'chart' as const },
      ],
    },
  ],
  foot: 'Dana Reyes',
};
const past: PastChat[] = [
  { id: 'late', title: 'Late orders this week', at: today, state: 'waiting' },
  { id: 'gloves', title: 'Glove prices', at: today - hour },
  { id: 'stock', title: 'Stock count for Dayton', at: today - day, pinned: true },
  { id: 'freight', title: 'Freight from Rotterdam', at: today - day },
  { id: 'spend', title: 'Q4 spend by supplier', at: today - 5 * day },
  { id: 'terms', title: 'Terms with Harbor Tooling', at: today - 20 * day },
];
const agents = [
  {
    value: 'orders',
    label: 'Orders',
    line: 'Follows orders and deliveries, and writes to suppliers.',
  },
  { value: 'stock', label: 'Stock', line: 'Counts what is on hand and says what runs out first.' },
  {
    value: 'money',
    label: 'Payments',
    line: 'Matches invoices to orders. It asks before it pays.',
  },
];
const models = [
  { value: 'quick', label: 'Quick', line: 'Answers and look-ups in a few seconds' },
  { value: 'careful', label: 'Careful', line: 'Checks each step. Slower and costs more' },
];
const starters = [
  { title: 'Which orders are late?', line: 'And which of them stop work', icon: 'truck' as const },
  { title: 'Compare glove prices', line: 'Across our three suppliers', icon: 'tag' as const },
  { title: 'Write to Harbor', line: 'About the held shipment', icon: 'mail' as const },
  {
    title: 'What runs out this week?',
    line: 'From the Dayton stock count',
    icon: 'package' as const,
  },
];

const first = `Two orders are late, and only one **stops work**.

| Order | Supplier | Days late | Value |
| --- | --- | ---: | ---: |
| PO-6038 | Harbor Tooling | 4 | $1,520.00 |
| PO-4807 | Kestrel Supply | 1 | $212.40 |

The end mills on PO-6038 are held at customs because a form is missing[^harbor]. Dayton runs out of them on **Thursday**. The coolant on PO-4807 can wait: Tulsa has 14 days of it.

I drafted the note to Harbor with the form attached. It goes out when you say so.`;

const written = `Two orders are late. The coolant can wait: Tulsa has 14 days of it, and the next load leaves Reno on Monday.

The end mills cannot:

- Dayton runs out on **Thursday**.
- Harbor needs the customs form *today*.

I can write that email for you now.`;

const source = () => ({
  name: 'Harbor email',
  title: 'Jan 14, 9:14',
  detail: 'A customs form is missing.',
});

function FirstAnswer() {
  const [answer, setAnswer] = useState<'approved' | 'rejected'>();
  return (
    <>
      <ToolCalls
        summary="Read 14 orders and 2 emails"
        calls={[
          {
            id: '1',
            verb: 'Searched',
            object: 'orders due this week',
            icon: 'search',
            ms: 640,
            input: { due_before: '2027-01-18', status: 'open' },
            output: [
              { order: 'PO-6038', supplier: 'Harbor Tooling', days_late: 4 },
              { order: 'PO-4807', supplier: 'Kestrel Supply', days_late: 1 },
            ],
          },
          {
            id: '2',
            verb: 'Read',
            object: 'the emails from Harbor',
            icon: 'mail',
            ms: 1300,
            output: { from: 'logistics@harbor.example', said: 'A customs form is missing.' },
          },
        ]}
      />
      <Answer>
        <Markdown text={first} source={source} />
      </Answer>
      <Approval
        title="Send the customs form to Harbor"
        from="Orders agent"
        approveLabel="Email it"
        askReason
        fields={[
          { id: 'to', label: 'To', value: 'logistics@harbor.example', required: true },
          { id: 'subject', label: 'Subject', value: 'Customs form for PO-6038', required: true },
        ]}
        answer={answer}
        by="Dana Reyes"
        outcome={answer === 'approved' ? 'Sent' : 'Nothing was sent'}
        onApprove={() => setAnswer('approved')}
        onReject={() => setAnswer('rejected')}
        onUndo={() => setAnswer(undefined)}
      />
    </>
  );
}

function Chat({ start }: { start: Turn[] }) {
  const [turns, setTurns] = useState(start);
  const [chats, setChats] = useState(past);
  const [current, setCurrent] = useState(start.length ? 'late' : undefined);
  const [title, setTitle] = useState('Late orders this week');
  const [agent, setAgent] = useState('orders');
  const [model, setModel] = useState('careful');
  const [files, setFiles] = useState<MessageAttachment[]>([]);
  const [isThinking, setThinking] = useState(false);
  const [end, setEnd] = useState<number>();
  const [ratings, setRatings] = useState<Record<string, 'good' | 'bad' | null>>({});
  const timer = useRef(0);

  const write = (to: number) => {
    setThinking(false);
    setEnd(to < written.length ? to : undefined);
    if (to < written.length) timer.current = window.setTimeout(write, 60, to + 9);
    else finish(written);
  };
  const finish = (text: string) => {
    clearTimeout(timer.current);
    setThinking(false);
    setEnd(undefined);
    if (!text) return;
    setTurns((now) => [
      ...now,
      {
        id: `${now.length}`,
        from: 'agent',
        at: Date.now(),
        content: (
          <Answer>
            <Markdown text={text} />
          </Answer>
        ),
        text,
        facts: ['2 steps', '3.4s', '$0.02'],
      },
    ]);
  };
  const ask = () => {
    setThinking(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(write, 1200, 9);
  };
  const open = (id: string | undefined) => {
    clearTimeout(timer.current);
    setThinking(false);
    setEnd(undefined);
    setCurrent(id);
    const chat = chats.find((each) => each.id === id);
    setTitle(chat?.title ?? '');
    setTurns(
      id === 'late'
        ? start
        : chat
          ? [
              { id: 'q', from: 'person', content: chat.title, at: chat.at },
              { id: 'r', from: 'agent', content: 'Nothing has changed since then.', at: chat.at },
            ]
          : [],
    );
  };

  return (
    <ChatScreen
      menu={menu}
      greeting="What should we work on?"
      starters={starters}
      agents={{ options: agents, value: agent, onChange: setAgent }}
      history={{
        chats,
        current,
        onOpen: open,
        onNew: () => open(undefined),
        onRename: (id, name) => {
          setChats((now) => now.map((chat) => (chat.id === id ? { ...chat, title: name } : chat)));
          if (id === current) setTitle(name);
        },
        onPin: (id, pinned) =>
          setChats((now) => now.map((chat) => (chat.id === id ? { ...chat, pinned } : chat))),
        onDelete: (id) => {
          setChats((now) => now.filter((chat) => chat.id !== id));
          if (id === current) open(undefined);
        },
      }}
      title={title || 'New chat'}
      onRename={setTitle}
      actions={[
        { label: 'Copy link', icon: 'link', onPress: () => {} },
        { label: 'Download', icon: 'download', onPress: () => {} },
      ]}
      turns={turns.map((turn) =>
        turn.from === 'agent' ? { ...turn, feedback: ratings[turn.id] ?? null } : turn,
      )}
      onRetry={() => {
        setTurns((now) => now.slice(0, -1));
        ask();
      }}
      onEdit={(id, text) => {
        setTurns((now) => [
          ...now.slice(
            0,
            now.findIndex((turn) => turn.id === id),
          ),
          { id, from: 'person', at: Date.now(), content: text, text },
        ]);
        ask();
      }}
      onFeedback={(id, value) => setRatings((now) => ({ ...now, [id]: value }))}
      working={
        isThinking ? (
          <Thinking>Reading the orders</Thinking>
        ) : (
          end !== undefined && (
            <Answer>
              <Markdown writing text={written.slice(0, end)} />
            </Answer>
          )
        )
      }
      message={{
        placeholder: 'Ask or give a job',
        model: { label: 'Model', options: models, value: model, onChange: setModel },
        attachments: files,
        onAttach: (added) =>
          setFiles((old) => [
            ...old,
            ...added.map((file) => ({
              id: `${file.name}-${old.length}`,
              name: file.name,
              size: file.size,
            })),
          ]),
        onRemoveAttachment: (id) => setFiles((now) => now.filter((file) => file.id !== id)),
        working: isThinking || end !== undefined,
        onStop: () => finish(written.slice(0, end ?? 0)),
        onSend: (text) => {
          const words = text || files.map((file) => file.name).join(', ');
          setFiles([]);
          if (!current) {
            setCurrent('new');
            setTitle(words);
            setChats((now) => [
              { id: 'new', title: words, at: Date.now() },
              ...now.filter((chat) => chat.id !== 'new'),
            ]);
          }
          setTurns((now) => [
            ...now,
            { id: `${now.length}`, from: 'person', at: Date.now(), content: words, text: words },
          ]);
          ask();
        },
      }}
    />
  );
}

export default function Example() {
  return (
    <Chat
      start={[
        {
          id: 'a',
          from: 'person',
          at: today,
          content: 'Which orders are late this week, and does it matter?',
          text: 'Which orders are late this week, and does it matter?',
        },
        {
          id: 'b',
          from: 'agent',
          at: today,
          content: <FirstAnswer />,
          text: first.replace('[^harbor]', ''),
          facts: ['2 steps', '4.2s', '$0.03'],
        },
      ]}
    />
  );
}

export function NewChat() {
  return <Chat start={[]} />;
}
