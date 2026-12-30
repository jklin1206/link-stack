import {
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
} from 'react';
import { AvatarGroup } from '../src/components/avatar-group/AvatarGroup';
import { ReadingBar } from '../src/components/reading-bar/ReadingBar';
import { VideoCard } from '../src/components/video-card/VideoCard';
import { ActivityFeed } from '../src/components/activity-feed/ActivityFeed';
import { AppFrame } from '../src/components/app-frame/AppFrame';
import { Board } from '../src/components/board/Board';
import { BulkBar } from '../src/components/bulk-bar/BulkBar';
import { Dialog } from '../src/components/dialog/Dialog';
import { NumberField } from '../src/components/number-field/NumberField';
import { Divider } from '../src/components/divider/Divider';
import { Tabs } from '../src/components/tabs/Tabs';
import { CopyButton } from '../src/components/copy-button/CopyButton';
import { Breadcrumb } from '../src/components/breadcrumb/Breadcrumb';
import { LineItems } from '../src/components/line-items/LineItems';
import { PickButton } from '../src/base/PickMenu';
import { Reactions } from '../src/components/reactions/Reactions';
import { SortList } from '../src/components/sort-list/SortList';
import { TimeAgo } from '../src/components/time-ago/TimeAgo';
import { Stat } from '../src/components/stat/Stat';
import { ProblemScreen } from '../src/components/problem-screen/ProblemScreen';
import { ScrollBox } from '../src/components/scroll-box/ScrollBox';
import { SourceFlow } from '../src/components/source-flow/SourceFlow';
import { SaveBar } from '../src/components/save-bar/SaveBar';
import { Button } from '../src/base/Controls';
import { StatRow } from '../src/components/stat-row/StatRow';
import { Table } from '../src/components/table/Table';
import { Toaster, useToast } from '../src/components/toast/Toaster';
import { Skeleton } from '../src/components/skeleton/Skeleton';

/* One state for each limit that the builders of the six apps met. */

function Says() {
  const toast = useToast();
  return (
    <>
      <Button onClick={() => toast({ text: 'Order sent' })}>Send</Button>
      <Button onClick={() => toast({ text: 'Order packed' })}>Pack</Button>
      <Button onClick={() => toast({ text: 'Not sent', tone: 'bad' })}>Fail</Button>
    </>
  );
}

const loaves = [
  { id: 'a', name: 'Rye', count: 111 },
  { id: 'b', name: 'Wheat', count: 8 },
];
const columns = [
  { id: 'name', name: 'Loaf', cell: (row: (typeof loaves)[number]) => row.name },
  { id: 'count', name: 'Count', number: true, cell: (row: (typeof loaves)[number]) => row.count },
];

const menu = {
  title: 'Bakery',
  groups: [{ items: [{ id: 'orders', label: 'Orders' }] }],
  onOpen: () => {},
};

function Framed() {
  return (
    <div style={{ height: 500 }}>
      <AppFrame menu={{ ...menu, current: 'orders' }}>
        <h1>Today's orders</h1>
      </AppFrame>
    </div>
  );
}

/** A list and its items are pages of one place in the menu. */
function Pages() {
  const [order, setOrder] = useState<number>();
  const [last, setLast] = useState<number>();
  const recent = [51, 52, 53].sort((a, b) => Number(b === last) - Number(a === last));
  return (
    <div style={{ height: 300 }}>
      <AppFrame menu={{ ...menu, current: 'orders' }} page={order ? `orders/${order}` : 'orders'}>
        {order ? (
          <>
            <button type="button" onClick={() => setOrder(undefined)}>
              Back
            </button>
            <h1>Order {order}</h1>
          </>
        ) : (
          <>
            <h1>Orders</h1>
            {Array.from({ length: 30 }, (_, at) => at + 1).map((each) => (
              <a
                key={each}
                href={`#orders/${each}`}
                onClick={(event) => {
                  event.preventDefault();
                  setOrder(each);
                }}
              >
                Open order {each}
              </a>
            ))}
            {[41, 42, 43].map((each) => (
              <button key={each} type="button" onClick={() => setOrder(each)}>
                Open
              </button>
            ))}
            <ul aria-label="Last seen first">
              {recent.map((each) => (
                <li key={each}>
                  Order {each}
                  <button
                    type="button"
                    onClick={() => {
                      setLast(each);
                      setOrder(each);
                    }}
                  >
                    Show
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </AppFrame>
    </div>
  );
}

/** New rows with much longer words, as the next page of a list brings. */
function Widths() {
  const [isLong, setLong] = useState(false);
  const rows = [{ id: 'a', name: isLong ? 'Seeded sourdough rye '.repeat(5) : 'Rye' }];
  return (
    <div style={{ width: 700 }}>
      <Button onClick={() => setLong(!isLong)}>Next page</Button>
      <Table
        label="Loaves"
        columns={[
          { id: 'name', name: 'Loaf', cell: (row) => row.name },
          { id: 'code', name: 'Code', width: 120, cell: () => (isLong ? 'W'.repeat(30) : 'A1') },
          { id: 'count', name: 'Count', width: 120, number: true, cell: () => 4 },
        ]}
        rows={rows}
        idOf={(row) => row.id}
        nameOf={(row) => row.name}
        chosen={[]}
        onChoose={() => {}}
        actions={() => [{ label: 'Delete', onPress: () => {} }]}
      />
    </div>
  );
}

function Amounts() {
  const [sent, setSent] = useState(0);
  return (
    <>
      <Dialog
        trigger={<button type="button">Refund</button>}
        title="Refund a payment"
        action={{ label: 'Refund now', onPress: () => setSent((count) => count + 1) }}
      >
        <NumberField label="Amount" value={385.12} onChange={() => {}} />
      </Dialog>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent((count) => count + 1);
        }}
      >
        <NumberField label="Deal" value={28_800} step={1000} onChange={() => {}} />
        <button type="submit">Save deal</button>
      </form>
      <NumberField label="Rows" value={4} buttons={false} onChange={() => {}} />
      <output>{sent}</output>
    </>
  );
}

function Bars() {
  const [count, setCount] = useState(2);
  const [changes, setChanges] = useState(1);
  return (
    <>
      <BulkBar count={count} onClear={() => setCount(0)} actions={[]} />
      <SaveBar count={changes} onSave={() => {}} onDiscard={() => setChanges(0)} />
    </>
  );
}

const rowsOf = (ids: string) =>
  [...ids].map((id) => ({ id, who: 'Sync', did: `row ${id}`, time: '9:00' }));
function CappedFeed() {
  const [isNext, setNext] = useState(false);
  return (
    <>
      <button type="button" data-next="" onClick={() => setNext(true)}>
        Next
      </button>
      <ActivityFeed
        live
        days={[
          { name: 'Today', items: rowsOf(isNext ? 'nab' : 'ab') },
          { name: 'Yesterday', items: rowsOf(isNext ? 'cd' : 'cde') },
        ]}
      />
    </>
  );
}

function OlderFeed() {
  const [step, setStep] = useState(0);
  const newest = new URLSearchParams(location.search).get('order') !== 'oldest';
  const flow = <T,>(rows: T[]) => (newest ? rows : [...rows].reverse());
  return (
    <>
      <button type="button" onClick={() => setStep(1)}>
        Older
      </button>
      <button type="button" onClick={() => setStep(2)}>
        Newer
      </button>
      <ActivityFeed
        live
        order={newest ? 'newest' : 'oldest'}
        days={flow([
          { name: 'Today', items: flow(rowsOf(step > 1 ? 'nab' : 'ab')) },
          { name: 'Yesterday', items: flow(rowsOf(step ? 'cde' : 'c')) },
          ...(step ? [{ name: 'Monday', items: rowsOf('f') }] : []),
        ])}
      />
    </>
  );
}

const feedSteps: Record<string, ComponentProps<typeof ActivityFeed>['days'][]> = {
  midnight: [
    [{ name: 'Today', items: rowsOf('cb') }],
    [
      { name: 'Today', items: rowsOf('d') },
      { name: 'Yesterday', items: rowsOf('cb') },
      { name: 'Monday', items: rowsOf('zy') },
    ],
  ],
  gap: [
    [{ name: 'Today', items: rowsOf('cb') }],
    [
      { name: 'Today', items: rowsOf('dcb') },
      { name: 'Yesterday', items: [] },
      { name: 'Monday', items: rowsOf('zy') },
    ],
  ],
  last: [
    [{ name: 'Today', items: rowsOf('cb') }],
    [{ name: 'Today', items: rowsOf('c') }],
    [{ name: 'Today', items: rowsOf('dc') }],
  ],
  empty: [[{ name: 'Today', items: rowsOf('cb') }], [], [{ name: 'Today', items: rowsOf('ed') }]],
};
function SteppedFeed() {
  const [at, setAt] = useState(0);
  const steps = feedSteps[new URLSearchParams(location.search).get('steps') ?? 'gap']!;
  return (
    <>
      <button type="button" onClick={() => setAt(at + 1)}>
        Step
      </button>
      <ActivityFeed live days={steps[at]!} />
      <p style={{ height: 200 }}>Below</p>
    </>
  );
}

const passes = 120;
function PassingBar({ page }: { page?: boolean }) {
  const [turn, setTurn] = useState(0);
  const isOpen = turn % 2 === 0;
  const text = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          const timer = setInterval(
            () =>
              setTurn((old) => {
                if (old >= passes) clearInterval(timer);
                return old >= passes ? old : old + 1;
              }),
            20,
          );
        }}
      >
        Come and go
      </button>
      <output>{turn}</output>
      {isOpen && (
        <>
          <ReadingBar {...(!page && { of: text })} />
          <div ref={text} style={{ height: 100, overflow: 'auto' }}>
            <p style={{ height: 900 }}>Text</p>
          </div>
        </>
      )}
    </>
  );
}

const crew = ['Ana Ito', 'Bo Lind', 'Cy Marsh'].map((name) => ({ name, agent: true }));
const crowd = Array.from({ length: 200 }, (_, at) => ({ name: `Person ${at + 1}`, href: '#' }));

const around: Record<string, CSSProperties> = {
  flush: {},
  clipped: { overflow: 'hidden' },
  padded: { padding: 16 },
};
const ends = (at: string) => (
  <>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBlock: 8 }}>
      <Button quiet>{at} quiet</Button>
      <Button>{at} main</Button>
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBlock: 8 }}>
      <a href="#left">{at} link</a>
      <a href="#right">{at} far link</a>
    </div>
  </>
);
const wide = (name: string) => (
  <button
    type="button"
    style={{ display: 'block', width: '100%', padding: '12px 0', textAlign: 'left' }}
  >
    {name}
  </button>
);
function Rings() {
  const place = new URLSearchParams(location.search).get('in') ?? 'flush';
  return (
    <div style={{ padding: place === 'flush' ? 0 : 20 }}>
      <div className={place === 'flush' ? undefined : 'part-panel'} style={around[place]}>
        <ScrollBox label="Rings" height={280}>
          {new URLSearchParams(location.search).has('rows') && wide('Edge row')}
          {ends('First')}
          {['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'].map((name) => (
            <div key={name}>{wide(`Row ${name}`)}</div>
          ))}
          {ends('Last')}
          {new URLSearchParams(location.search).has('rows') && wide('End row')}
        </ScrollBox>
      </div>
    </div>
  );
}

export const gapStates: Record<string, ComponentType> = {
  'feed-capped': CappedFeed,
  'feed-older': OlderFeed,
  'feed-steps': SteppedFeed,
  'bar-passing': () => <PassingBar />,
  'bar-passing-page': () => <PassingBar page />,
  'agents-together': () => (
    <>
      <AvatarGroup people={crew} />
      <AvatarGroup people={crew.map((each) => ({ ...each, href: '#' }))} />
    </>
  ),
  crowd: () => <AvatarGroup people={crowd} />,
  'video-embed': () => (
    <VideoCard
      title="Follow an import"
      poster="/approve.jpg"
      video={{ embed: 'http://video.test/clip' }}
    />
  ),
  rings: Rings,
  'flow-long': () => (
    <SourceFlow
      label="What feeds it"
      sources={[{ id: 'a', name: 'Purchasing_and_receiving_mailbox', state: 'on' }]}
      to={{ name: 'Procurement_and_supplier_workspace' }}
    />
  ),
  clocks: () => (
    <Toaster>
      <Says />
    </Toaster>
  ),
  framed: Framed,
  bars: Bars,
  amounts: Amounts,
  loading: () => (
    <>
      <Table
        label="Loaves"
        columns={columns}
        rows={[]}
        idOf={(row) => row.id}
        nameOf={(row) => row.name}
        loading
      />
      <Skeleton />
    </>
  ),
  stuck: () => (
    <div
      style={{
        width: new URLSearchParams(location.search).has('narrow') ? 390 : 1000,
        height: 400,
      }}
    >
      <AppFrame menu={menu}>
        <Table
          label="Loaves"
          sticks
          columns={columns.map((column) => ({ ...column, sort: column.cell }))}
          rows={Array.from({ length: 30 }, (_, at) => ({ id: `${at}`, name: 'Rye', count: at }))}
          idOf={(row) => row.id}
          nameOf={(row) => row.name}
        />
      </AppFrame>
    </div>
  ),
  lines: () => (
    <Toaster>
      <Says />
      <Divider />
      <Tabs label="Batch" value="a" tabs={[{ id: 'a', label: 'Dough' }]} onChange={() => {}} />
      <Table
        label="Loaves"
        columns={columns}
        rows={loaves}
        idOf={(row) => row.id}
        nameOf={(row) => row.name}
      />
      <StatRow
        stats={[
          { label: 'Loaves', value: '119' },
          { label: 'Ovens', value: '2' },
        ]}
      />
      <div style={{ '--part-figure-size': '32px' } as CSSProperties}>
        <Stat label="Time" value="1 h" />
      </div>
    </Toaster>
  ),
  copy: () => <CopyButton text="FH-1159" />,
  hints: () => (
    <>
      <PickButton label="Owner" icon="building">
        Ana
      </PickButton>
      <Reactions
        reactions={[{ id: 'a', icon: 'check', label: 'Agree', count: 1 }]}
        onReact={() => {}}
      />
      <SortList label="Steps" items={[{ id: 'a', label: 'Mix' }]} onMove={() => {}} />
      <TimeAgo date={new Date('2027-01-14T05:00:00Z')} />
      <Board
        label="Ideas"
        columns={[{ id: 'new', name: 'New' }]}
        cards={[{ id: 'a', column: 'new', title: 'Seeded rye', age: 3 }]}
        onMove={() => {}}
      />
      <Breadcrumb items={[{ label: 'Orders', href: '#orders' }, { label: 'Order eighteen' }]} />
      <LineItems
        items={[{ id: 'a', name: 'Rye', count: 1, price: 4 }]}
        onNew={() => ({ id: 'b', name: '', count: null, price: null })}
        onChange={() => {}}
        reorder
      />
    </>
  ),
  widths: Widths,
  nowhere: () => (
    <div style={{ height: 500 }}>
      <AppFrame menu={menu}>
        <ProblemScreen
          title="Order not found"
          line="It may have been cancelled."
          action={{ label: 'All orders', onPress: () => {} }}
        />
        <aside aria-label="Notes">Keep cold.</aside>
      </AppFrame>
    </div>
  ),
  pages: Pages,
};
