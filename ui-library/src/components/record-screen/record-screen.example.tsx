import { useState, type ReactNode } from 'react';
import { Changes } from '../changes/Changes';
import { DescriptionList } from '../description-list/DescriptionList';
import { NextStep } from '../next-step/NextStep';
import { Thinking } from '../thinking/Thinking';
import { Trace } from '../trace/Trace';
import { ActivityComposer, type NewActivity } from '../activity-composer/ActivityComposer';
import { ActivityTimeline, type TimelineEntry } from '../activity-timeline/ActivityTimeline';
import { AssignMenu } from '../assign-menu/AssignMenu';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../../base/Controls';
import { FactList } from '../fact-list/FactList';
import { RecordScreen } from './RecordScreen';
import { RelatedList } from '../related-list/RelatedList';
import { StageTracker } from '../stage-tracker/StageTracker';
import { StatusMenu } from '../status-menu/StatusMenu';
import { TaskList, type Task } from '../task-list/TaskList';
import { momentOf, sayDayOf, sayMoment } from '../../base/when';

const now = '2027-01-14T10:20';
const menu = {
  title: 'Tidewater',
  current: 'deals',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'deals', label: 'Deals', icon: 'chart' as const },
        { id: 'companies', label: 'Companies', icon: 'building' as const },
        { id: 'people', label: 'People', icon: 'users' as const },
        { id: 'tasks', label: 'Tasks', icon: 'check' as const, count: 3 },
      ],
    },
  ],
  foot: 'Dana Reyes',
};
const team = [
  { id: 'dana', name: 'Dana Reyes' },
  { id: 'noor', name: 'Noor Haddad' },
  { id: 'theo', name: 'Theo Lindqvist' },
];
const stages = [
  { id: 'lead', label: 'Lead' },
  { id: 'qualified', label: 'Qualified', tone: 'busy' as const },
  { id: 'proposal', label: 'Proposal', tone: 'you' as const },
  { id: 'won', label: 'Won', tone: 'ok' as const },
  { id: 'lost', label: 'Lost', tone: 'bad' as const },
];

const history: TimelineEntry[] = [
  {
    id: 'a1',
    kind: 'call',
    who: 'Dana Reyes',
    at: '2027-01-14T09:30',
    outcome: 'Connected',
    minutes: 18,
    text: 'Budget is approved. They want the rollout in two stages, front desk first.',
  },
  {
    id: 'a2',
    kind: 'change',
    who: 'Dana Reyes',
    at: '2027-01-14T09:52',
    title: 'moved the stage to Proposal',
  },
  {
    id: 'a3',
    kind: 'note',
    who: 'Noor Haddad',
    at: '2027-01-13T16:10',
    text: 'Legal wants our data terms before anything is signed.',
  },
  {
    id: 'a4',
    kind: 'email',
    who: 'Dana Reyes',
    at: '2027-01-11T11:02',
    title: 'Pricing for 40 seats',
    text: 'Sent the two options we talked about, monthly and yearly.',
  },
  {
    id: 'a5',
    kind: 'meeting',
    who: 'Theo Lindqvist',
    at: '2027-01-07T14:00',
    title: 'Product walkthrough',
    minutes: 45,
    text: 'Maya and Chidi joined. Questions were about reminders and reports.',
  },
];
const todo: Task[] = [
  { id: 'k1', title: 'Send the data terms to Ngozi', due: '2027-01-13' },
  { id: 'k2', title: 'Call Maya about the two stages', due: '2027-01-14T15:00', remind: true },
  { id: 'k3', title: 'Prepare the order form', due: '2027-01-19' },
];

export default function Example() {
  const [deal, setDeal] = useState({
    name: 'Fern & Co renewal',
    stage: 'proposal',
    owner: 'dana' as string | undefined,
    source: 'Referral',
    close: '2027-02-26',
    seats: '40',
  });
  const [entries, setEntries] = useState(history);
  const [isOther, setOther] = useState(false);
  const [tasks, setTasks] = useState(todo);
  const set = (change: Partial<typeof deal>) => setDeal((old) => ({ ...old, ...change }));
  const log = ({ kind, text, title, minutes, outcome, at, remind }: NewActivity) => {
    const id = crypto.randomUUID();
    if (kind === 'task') {
      setTasks((old) => [
        ...old,
        {
          id,
          title: title!,
          ...(at && { due: momentOf(at) }),
          ...(remind && { remind }),
        },
      ]);
    }
    setEntries((old) => [
      {
        id,
        kind,
        who: 'Dana Reyes',
        at: now,
        text,
        ...(title && { title }),
        ...(minutes && { minutes }),
        ...(outcome && { outcome }),
      },
      ...old,
    ]);
  };

  const next = tasks
    .filter((task) => !task.done && task.due && task.due.slice(0, 10) <= now.slice(0, 10))
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
  const nextDue = next?.due;
  const line =
    nextDue &&
    `Due ${(nextDue.includes('T') ? sayMoment(nextDue, now) : sayDayOf(nextDue, now)).toLowerCase()}`;

  if (isOther) {
    return (
      <RecordScreen
        menu={menu}
        place="second"
        direction="forward"
        header={{
          title: 'Second location',
          mark: <Avatar name="Fern & Co" size="large" />,
          facts: ['Fern & Co', '12 seats'],
          amount: '$4,200',
          onBack: () => setOther(false),
          backLabel: 'Back to Fern & Co renewal',
        }}
        details={
          <RelatedList
            title="Belongs to it"
            items={[
              {
                id: 'r',
                name: deal.name,
                line: 'The same company',
                icon: 'chart',
                onOpen: () => setOther(false),
              },
            ]}
          />
        }
      >
        <ActivityTimeline
          now={now}
          entries={[
            {
              id: 'b1',
              kind: 'note',
              who: 'Dana Reyes',
              at: '2027-01-12T10:00',
              text: 'They look at a second front desk in spring.',
            },
          ]}
        />
      </RecordScreen>
    );
  }
  return (
    <RecordScreen
      menu={menu}
      place="renewal"
      direction="back"
      header={{
        title: deal.name,
        mark: <Avatar name="Fern & Co" size="large" />,
        facts: ['Fern & Co', '40 seats', 'Closes Feb 26'],
        amount: '$14,880',
        stage: (
          <StatusMenu
            label="Stage"
            statuses={stages}
            value={deal.stage}
            onChange={(stage) => set({ stage })}
          />
        ),
        owner: (
          <AssignMenu
            label="Owner"
            me="dana"
            people={team}
            value={deal.owner}
            onChange={(owner) => set({ owner })}
          />
        ),
        onBack: () => {},
        backLabel: 'Back to deals',
        more: [
          { label: 'Copy link', icon: 'link', onPress: () => {} },
          'line',
          { label: 'Delete deal', icon: 'trash', danger: true, onPress: () => {} },
        ],
        children: (
          <Button quiet onClick={() => set({ stage: 'won' })}>
            Mark as won
          </Button>
        ),
      }}
      details={
        <>
          <FactList
            label="Deal details"
            facts={[
              {
                id: 'source',
                label: 'Source',
                value: deal.source,
                kind: 'choice',
                options: ['Referral', 'Website', 'Event', 'Cold call'],
                onSave: (source) => set({ source }),
              },
              {
                id: 'close',
                label: 'Close date',
                value: deal.close,
                kind: 'date',
                onSave: (close) => set({ close }),
              },
              {
                id: 'seats',
                label: 'Seats',
                value: deal.seats,
                onSave: (seats) => set({ seats }),
              },
              { id: 'created', label: 'Created', value: '2026-11-02', kind: 'date' },
            ]}
          />
          <section
            aria-label="Tasks"
            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}
          >
            <h3>Tasks</h3>
            <TaskList
              now={now}
              tasks={tasks}
              onToggle={(id, done) =>
                setTasks((old) => old.map((each) => (each.id === id ? { ...each, done } : each)))
              }
              onAdd={(task) => setTasks((old) => [...old, { id: crypto.randomUUID(), ...task }])}
              onDue={(id, due) =>
                setTasks((old) => old.map((each) => (each.id === id ? { ...each, due } : each)))
              }
              onDelete={(id) => setTasks((old) => old.filter((each) => each.id !== id))}
            />
          </section>
          <RelatedList
            title="People"
            add={{ label: 'Add a person', onPress: () => {} }}
            items={[
              {
                id: '1',
                name: 'Maya Okafor',
                line: 'Operations lead',
                person: true,
                onOpen: () => {},
              },
              { id: '2', name: 'Chidi Eze', line: 'Finance', person: true, onOpen: () => {} },
              { id: '3', name: 'Ngozi Adeyemi', line: 'Legal', person: true, onOpen: () => {} },
            ]}
          />
          <RelatedList
            title="Other deals"
            items={[
              {
                id: 'd1',
                name: 'Second location',
                line: 'Qualified',
                end: '$4,200',
                icon: 'chart',
                onOpen: () => setOther(true),
              },
              {
                id: 'd2',
                name: 'Onboarding package',
                line: 'Won',
                end: '$1,500',
                icon: 'chart',
                onOpen: () => {},
              },
            ]}
          />
        </>
      }
    >
      {next && line && (
        <NextStep
          title={next.title}
          line={line}
          action={{
            label: 'Mark done',
            onPress: () =>
              setTasks((old) =>
                old.map((each) => (each.id === next.id ? { ...each, done: true } : each)),
              ),
          }}
        />
      )}
      <ActivityComposer now={now} onAdd={log} recipients={['Maya Okafor', 'Chidi Eze']} />
      <ActivityTimeline
        now={now}
        entries={entries}
        onEdit={(id, text) =>
          setEntries((old) => old.map((each) => (each.id === id ? { ...each, text } : each)))
        }
        onDelete={(id) => {
          const entry = entries.find((each) => each.id === id)!;
          setEntries((old) => old.filter((each) => each.id !== id));
          return () => setEntries((old) => [...old, entry]);
        }}
      />
    </RecordScreen>
  );
}

const orderMenu = {
  title: 'Harbor Tooling',
  current: 'orders',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
        { id: 'invoices', label: 'Invoices', icon: 'file' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Agents',
      items: [{ id: 'agents', label: 'Jobs', icon: 'agent' as const, busy: true }],
    },
  ],
  foot: 'Dana Reyes',
};

export function WithAgent() {
  const [supplier, setSupplier] = useState('Harbor Tooling');
  const [due, setDue] = useState('Jan 21');
  const [applied, setApplied] = useState<string[]>();
  const [isWorking, setWorking] = useState(false);
  const [more, setMore] = useState<{ id: string; from: 'person' | 'agent'; content: ReactNode }[]>(
    [],
  );
  const ask = (text: string) => {
    setMore((old) => [...old, { id: `${old.length}`, from: 'person', content: text }]);
    setWorking(true);
    setTimeout(() => {
      setWorking(false);
      setMore((old) => [
        ...old,
        { id: `${old.length}`, from: 'agent', content: 'Kestrel can deliver on Jan 19.' },
      ]);
    }, 1400);
  };
  return (
    <RecordScreen
      menu={orderMenu}
      header={{
        title: 'Order 4021',
        status: { text: 'Late', tone: 'bad' },
        facts: [supplier, '$1,520', `due ${due}`],
        onBack: () => {},
        backLabel: 'Back to orders',
        more: [
          { label: 'Copy link', icon: 'link', onPress: () => {} },
          'line',
          { label: 'Cancel order', danger: true, onPress: () => {} },
        ],
        children: <Button>Send</Button>,
      }}
      agent={{
        message: { placeholder: 'Ask about this order', about: 'Order 4021', onSend: ask },
        working: isWorking && <Thinking>Asking the suppliers</Thinking>,
        turns: [
          { id: 'a', from: 'person', content: 'Can someone else bring this sooner?' },
          {
            id: 'b',
            from: 'agent',
            content: (
              <>
                <Trace
                  summary="Checked 3 suppliers"
                  steps={[
                    { id: '1', text: 'Read the order', icon: 'file' },
                    {
                      id: '2',
                      text: 'Asked for stock',
                      icon: 'search',
                      detail: 'Kestrel: 40 in stock\nHallam: 12 in stock',
                    },
                  ]}
                />
                <p>Kestrel has all 40 and is $36 cheaper.</p>
                <Changes
                  changes={[
                    { id: 'supplier', field: 'Supplier', from: 'Harbor Tooling', to: 'Kestrel' },
                    { id: 'due', field: 'Due', from: 'Jan 21', to: 'Jan 19' },
                  ]}
                  applied={applied}
                  onApply={(ids) => {
                    setApplied(ids);
                    if (ids.includes('supplier')) setSupplier('Kestrel Supply');
                    if (ids.includes('due')) setDue('Jan 19');
                  }}
                  onUndo={() => {
                    setApplied(undefined);
                    setSupplier('Harbor Tooling');
                    setDue('Jan 21');
                  }}
                />
              </>
            ),
          },
          ...more,
        ],
      }}
    >
      <NextStep
        title="Choose who delivers"
        line="Harbor is four days late. The agent found another supplier."
      />
      <StageTracker
        label="Order 4021"
        current={1}
        stages={[
          { name: 'Ordered', time: 'Jan 4' },
          { name: 'Confirmed', time: 'Waiting' },
          { name: 'Shipped' },
          { name: 'Delivered', time: due },
        ]}
      />
      <DescriptionList
        columns
        items={[
          { name: 'Supplier', value: supplier },
          { name: 'Item', value: 'End mill, 6 mm' },
          { name: 'Count', value: '40' },
          { name: 'Price', value: '$38.00' },
          { name: 'Site', value: 'Dayton' },
          { name: 'Ordered by', value: 'Dana Reyes' },
        ]}
      />
    </RecordScreen>
  );
}
