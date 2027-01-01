import { useState, type ComponentType } from 'react';
import { Tag } from '../src/base/Controls';
import { AppFrame } from '../src/components/app-frame/AppFrame';
import { BulkBar } from '../src/components/bulk-bar/BulkBar';
import { Message } from '../src/components/message/Message';
import { SaveBar } from '../src/components/save-bar/SaveBar';
import { SettingsRows } from '../src/components/settings-rows/SettingsRows';
import { Switch } from '../src/components/switch/Switch';
import { TextField } from '../src/components/text-field/TextField';
import { SortList } from '../src/components/sort-list/SortList';
import { Table, type TableColumn } from '../src/components/table/Table';

type Loaf = { id: string; name: string; email: string; price: number; note?: string };
const loaves: Loaf[] = [
  { id: 'rye', name: 'Rye', email: 'orders.morning@harborsidebakery.example', price: 4 },
  { id: 'oat', name: 'Oat', email: 'oat@mill.example', price: 3.5 },
  { id: 'spelt', name: 'Spelt', email: 'spelt@mill.example', price: 5 },
];
const columns: TableColumn<Loaf>[] = [
  { id: 'name', name: 'Loaf', width: 200, cell: (loaf) => loaf.name, sort: (loaf) => loaf.name },
  { id: 'email', name: 'Orders to', width: 280, cell: (loaf) => loaf.email },
  { id: 'price', name: 'Price', width: 120, kind: 'money', cell: (loaf) => loaf.price },
];
const about = {
  label: 'Loaves',
  columns,
  idOf: (loaf: Loaf) => loaf.id,
  nameOf: (loaf: Loaf) => loaf.name,
};

function Links() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <Table
      {...about}
      rows={loaves}
      href={(loaf) => `#${loaf.id}`}
      chosen={chosen}
      onChoose={setChosen}
    />
  );
}

function Reload() {
  const [problem, setProblem] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setProblem(true)}>
        Load again
      </button>
      <Table
        {...about}
        rows={loaves}
        {...(problem && {
          problem: { text: 'The loaves did not load.', onRetry: () => setProblem(false) },
        })}
      />
    </>
  );
}

function Arrives() {
  const [rows, setRows] = useState<Loaf[]>([]);
  return (
    <>
      <button type="button" onClick={() => setRows(loaves)}>
        Arrive
      </button>
      <Table {...about} rows={rows} loading={!rows.length} />
    </>
  );
}

const many = Array.from({ length: 60 }, (_, at) => ({
  id: `${at}`,
  name: `Loaf ${at}`,
  email: 'oat@mill.example',
  price: at,
}));
const Sticks = () => (
  <>
    <Table {...about} rows={many} sticks />
    <div style={{ height: 600 }} />
  </>
);

/** An app that takes the new order, but gives it back only later. */
function Late() {
  const [items, setItems] = useState(['Fern', 'Sage', 'Mint'].map((id) => ({ id, label: id })));
  return (
    <SortList
      label="Beds to water"
      items={items}
      onMove={(ids) => {
        setTimeout(() => setItems(ids.map((id) => ({ id, label: id }))), 400);
      }}
    />
  );
}

const suppliers = [
  { id: '1', name: 'Harbor Tooling', city: 'Dayton', state: 'Often late' },
  { id: '2', name: 'Kestrel Supply', city: 'Reno', state: 'Good' },
  { id: '3', name: 'Hallam Industrial', city: 'Tulsa', state: 'Good' },
  { id: '4', name: 'Northline Safety', city: 'Boise', state: 'New' },
  { id: '5', name: 'Pike & Sons', city: 'Akron', state: 'Good' },
];
type Supplier = (typeof suppliers)[number];
const menu = (current: string, onOpen: (id: string) => void) => ({
  title: 'Harbor Tooling',
  current,
  onOpen,
  groups: [
    {
      items: [
        { id: 'orders', label: 'Orders' },
        { id: 'suppliers', label: 'Suppliers' },
      ],
    },
  ],
});

/** Rows that open, can be chosen and have actions, over a bar, inside a frame. */
function Choose() {
  const [place, setPlace] = useState('suppliers');
  const [chosen, setChosen] = useState<string[]>([]);
  const [opened, setOpened] = useState<string>();
  const [said, setSaid] = useState('');
  const [text, setText] = useState('');
  const rows = suppliers.filter(({ name }) => name.toLowerCase().includes(text.toLowerCase()));
  return (
    <div style={{ height: 360 }}>
      <AppFrame menu={menu(place, setPlace)}>
        <TextField label="Search" value={text} onChange={setText} />
        <output>{said}</output>
        <Table<Supplier>
          label="Suppliers"
          rows={rows}
          idOf={({ id }) => id}
          nameOf={({ name }) => name}
          columns={[
            { id: 'name', name: 'Name', cell: ({ name }) => name },
            { id: 'city', name: 'City', cell: ({ city }) => city },
            { id: 'state', name: 'State', cell: ({ state }) => <Tag>{state}</Tag> },
          ]}
          current={opened}
          onOpen={setOpened}
          chosen={chosen}
          onChoose={setChosen}
          actions={({ name }) => [
            { label: 'Ask for prices', onPress: () => setSaid(`Asked ${name}`) },
          ]}
          filtered={text ? { by: `“${text}”`, onClear: () => setText('') } : undefined}
        />
        <BulkBar
          count={chosen.length}
          onClear={() => setChosen([])}
          actions={[
            { label: 'Export', onPress: () => {} },
            { label: 'Assign', quiet: true, onPress: () => {} },
          ]}
        />
      </AppFrame>
    </div>
  );
}

const wait = () => new Promise<void>((done) => setTimeout(done, 200));
function Saves() {
  const [isLate, setLate] = useState(false);
  const [street, setStreet] = useState('');
  const [saved, setSaved] = useState('');
  return (
    <div style={{ height: 420 }}>
      <AppFrame menu={menu('orders', () => {})}>
        <SettingsRows
          title="Emails"
          rows={[
            {
              id: 'late',
              name: 'Late orders',
              control: (save) => (
                <Switch
                  hideLabel
                  label="Late orders"
                  checked={isLate}
                  onChange={(on) =>
                    save(async () => {
                      await wait();
                      setLate(on);
                    })
                  }
                />
              ),
            },
          ]}
        />
        <TextField label="Street" value={street} onChange={setStreet} />
        {['Town', 'Hours', 'Gate', 'Phone', 'Note'].map((label) => (
          <TextField key={label} label={label} value="" onChange={() => {}} />
        ))}
        <SaveBar
          count={street === saved ? 0 : 1}
          onSave={async () => {
            await wait();
            setSaved(street);
          }}
          onDiscard={() => setStreet(saved)}
        />
      </AppFrame>
    </div>
  );
}

function Answers() {
  const [working, setWorking] = useState(true);
  return (
    <Message
      placeholder="Ask"
      onSend={() => {}}
      working={working}
      onStop={() => setWorking(false)}
    />
  );
}

/** The page of states is narrow. `?wide=900` gives a state the room of a desktop. */
const roomy = (State: ComponentType) => () => {
  const wide = Number(new URLSearchParams(location.search).get('wide'));
  return wide ? (
    <div style={{ width: wide }}>
      <State />
    </div>
  ) : (
    <State />
  );
};

export const tableStates = {
  'table-links': roomy(Links),
  'table-reload': Reload,
  'table-arrives': roomy(Arrives),
  'table-sticks': roomy(Sticks),
  'sort-late': Late,
  'message-works': Answers,
  'table-choose': roomy(Choose),
  saves: roomy(Saves),
};
