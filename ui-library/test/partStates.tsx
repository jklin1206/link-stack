import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { ColorField } from '../src/components/color-field/ColorField';
import { Button } from '../src/base/Controls';
import { DataGrid, type GridColumn, type GridLayout } from '../src/components/data-grid/DataGrid';
import { Dialog } from '../src/components/dialog/Dialog';
import { Gantt, type GanttDays, type GanttTask } from '../src/components/gantt/Gantt';
import { HoverCard } from '../src/components/hover-card/HoverCard';
import { isPhone, PhoneField } from '../src/components/phone-field/PhoneField';
import { SuggestField } from '../src/components/suggest-field/SuggestField';
import { Failure } from '../src/base/useTasks';

/** A test sends the name of a change, and the app makes it, also while a hand holds a bar. */
const useOrders = (orders: Record<string, () => void>) =>
  useEffect(() => {
    const names = Object.keys(orders);
    for (const name of names) addEventListener(name, orders[name]!);
    return () => {
      for (const name of names) removeEventListener(name, orders[name]!);
    };
  });

const long = 'Reseal the skylight over the stairwell on the north side before the first frost';
const tasks: GanttTask[] = [
  { id: 'a', name: 'Dig', from: '2027-03-01', to: '2027-03-05' },
  { id: 'b', name: 'Pour', from: '2027-03-08', to: '2027-03-10', after: ['a'] },
  { id: 'c', name: 'Locked', from: '2027-03-08', to: '2027-03-08', fixed: true },
];

function GanttApp({ saves }: { saves?: 'slow' | 'never' | 'late' }) {
  const [all, setAll] = useState(tasks);
  const [isShown, setShown] = useState(true);
  const [log, setLog] = useState('');
  const [isOpen, setOpen] = useState(true);
  const [isFull, setFull] = useState(false);
  const tries = useRef(0);
  const change = (id: string, part: Partial<GanttTask>) =>
    setAll((old) => old.map((task) => (task.id === id ? { ...task, ...part } : task)));
  useOrders({
    rename: () => change('b', { name: 'Pour the slab' }),
    retime: () => change('b', { from: '2027-03-20', to: '2027-03-22' }),
    lock: () => change('b', { fixed: true }),
    remove: () => setAll((old) => old.filter(({ id }) => id !== 'b')),
    clear: () => setAll([]),
    close: () => setOpen(false),
    fill: () => setFull(true),
    hide: () => setShown(false),
  });
  return (
    <>
      {isShown && (
        <Gantt
          label="House"
          tasks={all}
          today="2027-03-04"
          onOpen={(id) => setLog((old) => `${old} open:${id}`)}
          canMove={(_, to) =>
            isFull || to.to > '2027-03-25' ? 'The crew leaves on March 25.' : undefined
          }
          {...(isOpen && {
            onMove: async (id: string, to: GanttDays) => {
              setLog((old) => `${old} ${id}:${to.from}/${to.to}`);
              tries.current += 1;
              if (saves) await new Promise((resolve) => setTimeout(resolve, 300));
              // With "late" the first move works, but the app does not show it yet.
              if (saves === 'late' && tries.current === 1) return;
              if (saves === 'never' || saves === 'late') throw new Failure('You are offline.');
              change(id, to);
            },
          })}
        />
      )}
      <output>{log.trim()}</output>
    </>
  );
}

type Odd = { id: string; name: string | null; size: number | null; note: string };
const odd: Odd[] = [
  { id: '1', name: 'pear 10', size: 2, note: 'one\ttab' },
  { id: '2', name: 'Pear 9', size: null, note: 'a "quote"' },
  { id: '3', name: null, size: 2, note: '=1+1' },
  { id: '4', name: 'apple', size: -1, note: 'two\nlines' },
];
const oddColumns: GridColumn<Odd>[] = [
  { id: '__proto__', name: 'Name', value: (row) => row.name },
  { id: 'constructor', name: 'Size', kind: 'number', value: (row) => row.size },
  { id: 'toString', name: 'Note', value: (row) => row.note },
];
function OddGrid() {
  const [rows, setRows] = useState(odd);
  const [log, setLog] = useState('');
  useOrders({
    add: () => setRows((old) => [{ ...old[0]!, id: '0', name: 'fig' }, ...old]),
    clear: () => setRows([]),
  });
  return (
    <>
      <DataGrid
        label="Odd"
        columns={oddColumns}
        rows={rows}
        idOf={(row) => row.id}
        onOpen={setLog}
      />
      <output>{log}</output>
    </>
  );
}
function KeptGrid() {
  const [layout, setLayout] = useState<GridLayout>({ widths: { b: 200 }, pinned: ['c'] });
  const columns = useMemo(
    () =>
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id): GridColumn<number> => ({
        id,
        name: `Column ${id}`,
        value: (row) => `${id}${row}`,
      })),
    [],
  );
  const rows = useMemo(() => Array.from({ length: 300 }, (_, at) => at), []);
  return (
    <>
      <DataGrid
        label="Kept"
        columns={columns}
        rows={rows}
        idOf={String}
        layout={layout}
        onLayout={setLayout}
      />
      <output>{JSON.stringify(layout)}</output>
    </>
  );
}
function BigGrid() {
  const columns = useMemo(
    () =>
      Array.from({ length: 12 }, (_, at): GridColumn<number> => ({
        id: String(at),
        name: `Column ${at}`,
        ...(at % 3 === 1 && { kind: 'number' as const }),
        value: (row) => (at % 3 === 1 ? (row * 37) % 1000 : `Cell ${row}.${at}`),
      })),
    [],
  );
  const rows = useMemo(() => Array.from({ length: 10_000 }, (_, at) => at), []);
  return <DataGrid label="Big" columns={columns} rows={rows} idOf={String} height={640} />;
}

function Phone({ country, start = '' }: { country?: string; start?: string }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <form>
        <PhoneField
          label="Phone"
          name="phone"
          value={value}
          onChange={setValue}
          {...(country && { country })}
        />
      </form>
      <output>{`${value} ${isPhone(value)}`}</output>
    </>
  );
}
function Color({ start }: { start: string }) {
  const [value, setValue] = useState(start);
  const [isOff, setOff] = useState(false);
  useOrders({ replace: () => setValue('#123456'), disable: () => setOff(true) });
  return (
    <>
      <ColorField label="Color" value={value} onChange={setValue} disabled={isOff} />
      <output>{value}</output>
    </>
  );
}
function Suggest() {
  const [value, setValue] = useState('');
  const [sent, setSent] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(value);
      }}
    >
      <SuggestField
        label="City"
        value={value}
        onChange={setValue}
        suggestions={['Oslo', 'Osaka']}
      />
      <button>Send</button>
      <output>{sent}</output>
    </form>
  );
}

/** The page of the states is as narrow as a phone. */
const Wide = ({ children }: { children: ReactNode }) => (
  <div style={{ width: 'calc(100vw - 48px)' }}>{children}</div>
);

const own: Record<string, ComponentType> = {
  'gantt-app': () => <GanttApp />,
  'gantt-slow': () => <GanttApp saves="slow" />,
  'gantt-fails': () => <GanttApp saves="never" />,
  'gantt-late': () => <GanttApp saves="late" />,
  'gantt-empty': () => <Gantt label="House" tasks={[]} />,
  'gantt-long': () => (
    <Gantt
      label="House"
      tasks={[
        { id: 'a', name: long, from: '2027-01-04', to: '2027-12-30', done: 2 },
        { id: 'b', name: long, from: '2027-02-04', to: '2027-02-04', after: ['a', 'b', 'gone'] },
      ]}
    />
  ),
  'grid-odd': OddGrid,
  'grid-kept': KeptGrid,
  'grid-big': BigGrid,
  'grid-empty': () => (
    <DataGrid label="None" columns={oddColumns} rows={[]} idOf={(row) => row.id} />
  ),
  'grid-loading': () => (
    <DataGrid label="None" columns={oddColumns} rows={[]} idOf={(row) => row.id} loading />
  ),
  'grid-problem': () => (
    <DataGrid
      label="Old"
      columns={oddColumns}
      rows={odd}
      idOf={(row) => row.id}
      problem={{ text: 'These are from this morning.', onRetry: () => {} }}
    />
  ),
  'phone-us': () => <Phone />,
  'phone-gb': () => <Phone country="GB" />,
  'phone-set': () => <Phone start="+12125550123" />,
  'phone-odd': () => <Phone start="555 0123" />,
  'color-grey': () => <Color start="#2b59c3" />,
  'color-odd': () => <Color start="blue" />,
  'suggest-form': Suggest,
  'hover-dialog': () => (
    <Dialog trigger={<Button>Open</Button>} title="Team">
      <HoverCard trigger={<a href="#marta">Marta</a>}>Hut warden</HoverCard>
    </Dialog>
  ),
};

export const partStates = Object.fromEntries(
  Object.entries(own).map(([name, State]) => [
    name,
    () =>
      /^(gantt|grid)/.test(name) ? (
        <Wide>
          <State />
        </Wide>
      ) : (
        <State />
      ),
  ]),
);
