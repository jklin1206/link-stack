import { useState } from 'react';
import { AssignMenu } from '../assign-menu/AssignMenu';
import { InboxScreen, type InboxItem } from './InboxScreen';
import { PersonPanel } from '../person-panel/PersonPanel';
import { PriorityMenu, type Priority } from '../priority-mark/PriorityMark';
import { ReplyBox, type Reply, type ReplyBoxProps } from '../reply-box/ReplyBox';
import { SnoozeMenu } from '../snooze-menu/SnoozeMenu';
import { StatusMenu } from '../status-menu/StatusMenu';
import { Thread, type ThreadItem } from '../thread/Thread';

const now = '2027-01-14T10:20';
const me = 'dana';
const people = [
  { id: me, name: 'Dana Reyes', hint: '4 open' },
  { id: 'noor', name: 'Noor Haddad', hint: '7 open' },
  { id: 'theo', name: 'Theo Lindqvist', hint: '2 open' },
  { id: 'ana', name: 'Ana Moreira', hint: 'Away' },
];
const saved = [
  {
    id: 'export',
    title: 'Export is on its way',
    group: 'Bookings',
    text: 'Hi {first_name}, the export runs now. You will get it by email within 10 minutes.\n\n{agent}',
  },
  {
    id: 'refund',
    title: 'Refund sent',
    group: 'Billing',
    text: 'Hi {first_name}, the refund is on its way. It takes 3 to 5 working days to show.\n\n{agent}',
  },
  {
    id: 'call',
    title: 'Offer a call',
    group: 'General',
    text: 'Hi {first_name}, shall we look at this together? I am free tomorrow from 9 to 12.\n\n{agent}',
  },
];

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="#f4f4f6"/><rect x="24" y="24" width="592" height="56" rx="8" fill="#fff"/><rect x="44" y="44" width="160" height="16" rx="4" fill="#d5d6dc"/><rect x="24" y="96" width="592" height="280" rx="8" fill="#fff"/><g fill="#e4e5ea"><rect x="44" y="120" width="552" height="28" rx="4"/><rect x="44" y="164" width="552" height="28" rx="4"/><rect x="44" y="208" width="552" height="28" rx="4"/></g><rect x="200" y="268" width="240" height="72" rx="12" fill="#ffe6e3"/><text x="320" y="310" font-family="sans-serif" font-size="20" text-anchor="middle" fill="#b3261a">Export failed (504)</text></svg>',
)}`;

type Ticket = {
  id: string;
  from: string;
  company: string;
  email: string;
  subject: string;
  time: string;
  unread?: boolean;
  priority: Priority;
  owner?: string | undefined;
  status: string;
  tags: string[];
  waiting?: InboxItem['waiting'];
  plan: string;
  spend: string;
  items: ThreadItem[];
};

const customer = (id: string, name: string, at: string, text: string): ThreadItem => ({
  id,
  side: 'customer',
  from: { name },
  at,
  text,
});
const team = (id: string, name: string, at: string, text: string): ThreadItem => ({
  id,
  side: 'team',
  from: { name },
  at,
  text,
});

const short = (
  id: string,
  from: string,
  company: string,
  subject: string,
  text: string,
  time: string,
  more: Partial<Ticket> = {},
): Ticket => ({
  id,
  from,
  company,
  email: `${from.split(' ')[0]!.toLowerCase()}@${company.toLowerCase().replace(/\W+/g, '')}.example`,
  subject,
  time,
  priority: 'normal',
  status: 'open',
  tags: [],
  plan: 'Team',
  spend: '$2,160',
  items: [customer(`${id}-1`, from, '2027-01-13T15:40', text)],
  ...more,
});

const start: Ticket[] = [
  {
    ...short('t1', 'Maya Okafor', 'Fern & Co', 'Booking export fails for December', '', '9:52'),
    unread: true,
    priority: 'urgent',
    owner: me,
    tags: ['bug'],
    waiting: { text: '40 min left', soon: true },
    plan: 'Business',
    spend: '$14,880',
    items: [
      customer(
        'm1',
        'Maya Okafor',
        '2027-01-12T16:05',
        'Hi, we want to move our year-end report to your export. Does it include cancelled bookings?',
      ),
      team(
        'm2',
        'Dana Reyes',
        '2027-01-12T16:31',
        'Hi Maya, yes. Turn on “Include cancelled” under Export, and they get their own column.',
      ),
      customer('m3', 'Maya Okafor', '2027-01-13T09:12', 'Perfect, thank you.'),
      {
        type: 'event',
        id: 'e1',
        at: '2027-01-14T09:41',
        text: 'Noor Haddad set the priority to urgent',
      },
      {
        ...customer(
          'm4',
          'Maya Okafor',
          '2027-01-14T09:38',
          'The December export stops halfway with an error. Our accountant needs it by Friday.\n\nI attached what we see.',
        ),
        files: [
          { id: 'f1', name: 'export-error.png', size: 182_000, preview: picture, url: picture },
          { id: 'f2', name: 'december-bookings.csv', size: 48_200, url: 'data:text/csv,date' },
        ],
      } as ThreadItem,
      {
        id: 'n1',
        side: 'team',
        note: true,
        from: { name: 'Noor Haddad' },
        at: '2027-01-14T09:47',
        text: 'Same 504 as Harbor last week. Exports over 5,000 rows time out. Splitting by month works as a way round.',
      },
      customer('m5', 'Maya Okafor', '2027-01-14T09:52', 'Is there a way to get it today?'),
    ],
  },
  short(
    't2',
    'Jonas Weber',
    'Kestrel Studios',
    'Charged twice for the January invoice',
    'We see two charges of $240 on the 2nd. Can you refund one?',
    '9:14',
    {
      unread: true,
      priority: 'high',
      tags: ['billing'],
      waiting: { text: '2 h late', late: true },
    },
  ),
  short(
    't3',
    'Priya Raman',
    'Northlight Physio',
    'Add a second location',
    'We open a second clinic in March. How do we add it without paying twice?',
    '8:48',
    { unread: true, owner: 'noor', waiting: { text: '3 h left' }, tags: ['sales'] },
  ),
  short(
    't4',
    'Sam Whitfield',
    'Copper Kettle Cooking School and Catering Company',
    'Reminder emails arrive in the wrong language for our French-speaking guests',
    'Two guests told us their reminder came in English, although the booking page was French.',
    'Yesterday',
    { priority: 'low', owner: 'theo' },
  ),
  short(
    't5',
    'Lena Fischer',
    'Juniper Yoga',
    'Can members pause a pass?',
    'A member breaks a leg. We would like to pause the pass rather than refund it.',
    'Yesterday',
    { owner: me, waiting: { text: '1 d left' } },
  ),
  short(
    't6',
    'Omar Siddiqui',
    'Harbor Dental',
    'Calendar sync stopped on Monday',
    'Nothing has come across since Monday morning.',
    'Mon',
    { priority: 'high', owner: 'noor' },
  ),
];

const views = [
  { id: 'open', label: 'All open', icon: 'inbox' as const },
  { id: 'mine', label: 'Mine', icon: 'user' as const },
  { id: 'none', label: 'Unassigned', icon: 'users' as const },
  { id: 'closed', label: 'Closed', icon: 'check' as const },
];
const inView = (ticket: Ticket, view: string) =>
  view === 'closed'
    ? ticket.status === 'closed'
    : ticket.status !== 'closed' &&
      (view === 'open' || (view === 'mine' ? ticket.owner === me : !ticket.owner));

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((done, stop) => {
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      stop(signal.reason);
    });
  });

const draft: NonNullable<ReplyBoxProps['onDraft']> = async (ask, write, signal) => {
  await wait(500, signal);
  const text = ask.shorter
    ? 'Hi Maya, export one month at a time for now. That works today. We are fixing the timeout.\n\nDana'
    : `${ask.tone === 'Formal' ? 'Dear Maya' : 'Hi Maya'}, sorry about that. Large exports time out at the moment. Until it is fixed, export one week or one month at a time; each file finishes in under a minute. If it helps, I can run December for you and send it this morning.\n\nDana`;
  const words = text.split(' ');
  for (let count = 3; count < words.length + 3; count += 3) {
    write(words.slice(0, count).join(' '));
    await wait(60, signal);
  }
  return {
    sources: [
      { id: 's1', title: 'Exports: size limits' },
      { id: 's2', title: 'Harbor Dental, Jan 7' },
    ],
  };
};

export default function Example() {
  const [tickets, setTickets] = useState(start);
  const [current, setCurrent] = useState<string | undefined>(() =>
    window.innerWidth < 700 ? undefined : 't1',
  );
  const [view, setView] = useState('open');
  const [query, setQuery] = useState('');
  const [tags, setTags] = useState([
    { id: 'bug', label: 'Bug', tone: 'bad' as const },
    { id: 'billing', label: 'Billing', tone: 'you' as const },
    { id: 'sales', label: 'Sales', tone: 'ok' as const },
    { id: 'feature', label: 'Feature wish', tone: 'busy' as const },
  ]);

  const change = (id: string, next: (ticket: Ticket) => Partial<Ticket>) =>
    setTickets((old) => old.map((each) => (each.id === id ? { ...each, ...next(each) } : each)));
  const words = query.trim().toLowerCase();
  const found = tickets.filter(
    (each) =>
      inView(each, view) &&
      `${each.from} ${each.company} ${each.subject}`.toLowerCase().includes(words),
  );
  const ticket = tickets.find((each) => each.id === current);
  const name = (id: string | undefined) => people.find((each) => each.id === id)?.name;
  const event = (text: string): ThreadItem => ({
    type: 'event',
    id: crypto.randomUUID(),
    at: now,
    text,
  });
  const close = (id: string) =>
    change(id, (old) => ({
      status: 'closed',
      waiting: undefined,
      items: [...old.items, event('Dana Reyes closed the conversation')],
    }));

  const send = ({ text, mode, files, close: closes }: Reply) => {
    if (!ticket) return;
    const id = crypto.randomUUID();
    const before = ticket;
    change(ticket.id, (old) => ({
      items: [
        ...old.items,
        {
          id,
          side: 'team',
          note: mode === 'note',
          from: { name: 'Dana Reyes' },
          at: now,
          text,
          state: 'sent',
          files: files.map((file) => ({ id: file.name, name: file.name, size: file.size })),
        },
      ],
      ...(mode === 'reply' && { waiting: undefined, status: closes ? 'closed' : 'waiting' }),
    }));
    return () =>
      change(before.id, (old) => ({
        items: old.items.filter((each) => each.id !== id),
        waiting: before.waiting,
        status: before.status,
      }));
  };

  return (
    <InboxScreen
      menu={{
        title: 'Tidewater',
        current: 'inbox',
        onOpen: () => {},
        groups: [
          {
            items: [
              { id: 'home', label: 'Home', icon: 'home' },
              { id: 'inbox', label: 'Inbox', icon: 'inbox' },
              { id: 'customers', label: 'Customers', icon: 'users' },
              { id: 'reports', label: 'Reports', icon: 'chart' },
            ],
          },
        ],
        foot: 'Dana Reyes',
      }}
      views={views.map((each) => ({
        ...each,
        count: tickets.filter((one) => inView(one, each.id)).length,
      }))}
      view={view}
      onView={(id) => {
        setView(id);
        setCurrent(undefined);
      }}
      search={{ value: query, onChange: setQuery }}
      {...(query && { onClearFilters: () => setQuery('') })}
      items={found.map((each) => {
        const last = [...each.items].reverse().find((item) => item.type !== 'event' && !item.note);
        return {
          id: each.id,
          from: each.from,
          subject: each.subject,
          line: String(last && 'text' in last ? last.text : ''),
          time: each.time,
          unread: each.unread === true,
          priority: each.priority,
          waiting: each.waiting,
          assignee: each.owner ? { name: name(each.owner)! } : undefined,
        };
      })}
      current={current}
      onOpen={(id) => {
        setCurrent(id);
        if (id) change(id, () => ({ unread: false }));
      }}
      onDone={close}
      bulk={[
        {
          label: 'Assign to me',
          icon: 'user',
          onPress: (ids) => ids.forEach((id) => change(id, () => ({ owner: me }))),
        },
        { label: 'Close', icon: 'check', onPress: (ids) => ids.forEach(close) },
      ]}
      tools={
        ticket && (
          <>
            <AssignMenu
              me={me}
              people={people}
              value={ticket.owner}
              onChange={(owner) =>
                change(ticket.id, (old) => ({
                  owner,
                  items: [
                    ...old.items,
                    event(
                      owner
                        ? `Dana Reyes assigned this to ${name(owner)}`
                        : 'Dana Reyes unassigned this',
                    ),
                  ],
                }))
              }
            />
            <StatusMenu
              value={ticket.status}
              onChange={(status) => change(ticket.id, () => ({ status }))}
            />
            <PriorityMenu
              value={ticket.priority}
              onChange={(priority) => change(ticket.id, () => ({ priority }))}
            />
            <SnoozeMenu
              now={now}
              onSnooze={(date) =>
                change(ticket.id, (old) => ({
                  status: 'waiting',
                  items: [
                    ...old.items,
                    event(`Dana Reyes snoozed this until ${date.toDateString().slice(0, 10)}`),
                  ],
                }))
              }
            />
          </>
        )
      }
      reply={
        ticket && (
          <ReplyBox
            draftKey={`example ${ticket.id}`}
            to={{ name: ticket.from, address: ticket.email }}
            savedReplies={saved}
            fill={{ agent: 'Dana' }}
            onDraft={ticket.id === 't1' ? draft : async () => null}
            onSend={send}
          />
        )
      }
      panel={
        ticket && (
          <PersonPanel
            name={ticket.from}
            line={ticket.company}
            plan={{ text: `${ticket.plan} plan`, tone: 'busy' }}
            contacts={[{ icon: 'mail', value: ticket.email }]}
            figures={[
              { label: 'Spent to date', value: ticket.spend },
              { label: 'Conversations', value: '12' },
            ]}
            tags={{
              tags,
              value: ticket.tags,
              onChange: (next) => change(ticket.id, () => ({ tags: next })),
              onCreate: (label) => {
                const id = label.toLowerCase();
                setTags((old) => [...old, { id, label, tone: 'busy' as const }]);
                change(ticket.id, (old) => ({ tags: [...old.tags, id] }));
              },
            }}
            facts={[
              { id: 'since', label: 'Customer since', value: 'Mar 2025' },
              { id: 'seats', label: 'Seats', value: '8 of 10' },
              { id: 'zone', label: 'Time zone', value: 'Lagos, +1' },
            ]}
            history={[
              { id: '2', title: 'Wrote today', time: ticket.time },
              { id: '1', title: 'Moved to the paid plan', time: 'Mar 2025' },
            ]}
            lists={[
              {
                title: 'Other conversations',
                items: [
                  {
                    id: 'a',
                    name: 'Gift cards at checkout',
                    line: 'Closed Dec 3',
                    icon: 'chat',
                  },
                  {
                    id: 'b',
                    name: 'Move to yearly billing',
                    line: 'Closed Oct 19',
                    icon: 'chat',
                  },
                ],
              },
            ]}
          />
        )
      }
    >
      {ticket && (
        <Thread
          key={ticket.id}
          now={now}
          newSince={ticket.id === 't1' ? 'm5' : undefined}
          items={ticket.items}
        />
      )}
    </InboxScreen>
  );
}
