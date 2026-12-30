import { useState, type ComponentType } from 'react';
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
};
