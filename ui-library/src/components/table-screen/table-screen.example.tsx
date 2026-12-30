import { useState } from 'react';
import { Button, Tag, type Tone } from '../../base/Controls';
import { DescriptionList } from '../description-list/DescriptionList';
import { Drawer } from '../drawer/Drawer';
import { format } from '../format/format';
import type { TableOrder } from '../table/Table';
import { TableScreen } from './TableScreen';
import { ViewOptions } from '../view-options/ViewOptions';

const menu = {
  title: 'Harbor Tooling',
  current: 'suppliers',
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

type Supplier = {
  id: string;
  name: string;
  city: string;
  state: string;
  tone: Tone;
  spend: number;
};
const first: Supplier[] = [
  {
    id: '1',
    name: 'Harbor Tooling',
    city: 'Dayton',
    state: 'Often late',
    tone: 'bad',
    spend: 48200,
  },
  { id: '2', name: 'Kestrel Supply', city: 'Reno', state: 'Good', tone: 'ok', spend: 31400 },
  { id: '3', name: 'Hallam Industrial', city: 'Tulsa', state: 'Good', tone: 'ok', spend: 22900 },
  { id: '4', name: 'Northline Safety', city: 'Boise', state: 'New', tone: 'busy', spend: 1800 },
  { id: '5', name: 'Pike & Sons', city: 'Akron', state: 'Good', tone: 'ok', spend: 12600 },
  {
    id: '6',
    name: 'Alder Fasteners',
    city: 'Dayton',
    state: 'Often late',
    tone: 'bad',
    spend: 9400,
  },
  { id: '7', name: 'Quarry Steel', city: 'Tulsa', state: 'Good', tone: 'ok', spend: 67100 },
];
const words = ['Tooling', 'Supply', 'Steel', 'Safety', 'Fasteners', 'Abrasives'];
const places = ['Dayton', 'Reno', 'Tulsa', 'Boise', 'Akron'];
const suppliers: Supplier[] = [
  ...first,
  ...Array.from({ length: 141 }, (_, at) => ({
    id: String(at + 8),
    name: `${['Marlow', 'Birch', 'Corven', 'Delmar', 'Ostler', 'Tamsin', 'Wexley'][at % 7]} ${words[at % 6]} ${at + 8}`,
    city: places[at % 5] ?? '',
    state: at % 9 ? 'Good' : 'New',
    tone: at % 9 ? ('ok' as const) : ('busy' as const),
    spend: 900 + ((at * 7919) % 60000),
  })),
];
const columns = [
  {
    id: 'name',
    name: 'Name',
    fixed: true,
    cell: (supplier: Supplier) => supplier.name,
    sort: (supplier: Supplier) => supplier.name,
  },
  { id: 'city', name: 'City', extra: true, cell: (supplier: Supplier) => supplier.city },
  {
    id: 'state',
    name: 'State',
    cell: (supplier: Supplier) => <Tag tone={supplier.tone}>{supplier.state}</Tag>,
  },
  {
    id: 'spend',
    name: 'Spend',
    kind: 'money' as const,
    cell: (supplier: Supplier) => supplier.spend,
    sort: (supplier: Supplier) => supplier.spend,
  },
];

export default function Example() {
  const [chosen, setChosen] = useState(['1', '6']);
  const [values, setValues] = useState<Record<string, string[]>>({});
  const [text, setText] = useState('');
  const [order, setOrder] = useState<TableOrder>();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(7);
  const [hidden, setHidden] = useState<string[]>([]);
  const [isDense, setDense] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [note, setNote] = useState('');
  /** A new list starts at its first page, with nothing open. */
  const fromStart =
    <Value,>(set: (value: Value) => void) =>
    (value: Value) => {
      set(value);
      setPage(1);
      setOpenId(undefined);
    };

  const found = suppliers.filter(
    (supplier) =>
      supplier.name.toLowerCase().includes(text.toLowerCase()) &&
      (!values.state || values.state.includes(supplier.state)) &&
      (!values.city || values.city.includes(supplier.city)),
  );
  if (order) {
    const turn = order.down ? -1 : 1;
    found.sort((a, b) =>
      order.id === 'spend'
        ? turn * (a.spend - b.spend)
        : turn * a.name.localeCompare(b.name, 'en', { numeric: true }),
    );
  }
  const rows = found.slice((page - 1) * size, page * size);
  const at = found.findIndex((supplier) => supplier.id === openId);
  const open = found[at];
  const optionsOf = (key: 'state' | 'city') =>
    [...new Set(suppliers.map((supplier) => supplier[key]))].map((value) => ({
      value,
      label: value,
      count: suppliers.filter((supplier) => supplier[key] === value).length,
    }));

  return (
    <TableScreen
      menu={menu}
      title="Suppliers"
      filters={{
        search: { value: text, onChange: fromStart(setText), placeholder: 'Search suppliers' },
        values,
        onChange: fromStart(setValues),
        count: found.length,
        filters: [
          { id: 'state', name: 'State', many: true, options: optionsOf('state') },
          { id: 'city', name: 'City', many: true, options: optionsOf('city') },
        ],
        children: (
          <ViewOptions
            columns={columns}
            hidden={hidden}
            onHidden={setHidden}
            dense={isDense}
            onDense={setDense}
          />
        ),
      }}
      table={{
        label: 'Suppliers',
        columns,
        rows,
        idOf: (supplier) => supplier.id,
        nameOf: (supplier) => supplier.name,
        order,
        onOrder: fromStart(setOrder),
        hidden,
        dense: isDense,
        chosen,
        onChoose: setChosen,
        current: open?.id,
        onOpen: setOpenId,
        actions: (supplier) => [
          { label: 'Open', onPress: () => setOpenId(supplier.id) },
          { label: 'Ask for new prices', onPress: () => setNote(`Asked ${supplier.name}`) },
        ],
        empty: 'No suppliers yet.',
      }}
      pages={{
        page,
        total: found.length,
        pageSize: size,
        onChange: setPage,
        sizes: [7, 25, 50],
        onSize: fromStart(setSize),
      }}
      canChooseAll
      bulk={(ids, isAll) => [
        {
          label: 'Ask for new prices',
          onPress: () => {
            setNote(`Asked ${isAll ? found.length : ids.length} suppliers`);
            setChosen(isAll ? [] : chosen.filter((id) => !ids.includes(id)));
          },
        },
        { label: 'Export', quiet: true, icon: 'download', onPress: () => {} },
      ]}
      aside={
        <Drawer
          beside
          open={open !== undefined}
          onOpenChange={(isOpen) => !isOpen && setOpenId(undefined)}
          title={open?.name ?? ''}
          place={{
            at: at + 1,
            total: found.length,
            onMove: (next) => {
              setOpenId(found[next - 1]?.id);
              setPage(Math.ceil(next / size));
            },
          }}
        >
          {open && (
            <DescriptionList
              items={[
                { name: 'City', value: open.city },
                { name: 'State', value: open.state },
                { name: 'Spend', value: format.money(open.spend) },
              ]}
            />
          )}
        </Drawer>
      }
    >
      {note && <span role="status">{note}</span>}
      <Button icon="add">New supplier</Button>
    </TableScreen>
  );
}
