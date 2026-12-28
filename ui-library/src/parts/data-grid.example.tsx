import { useState } from 'react';
import { DataGrid, type GridColumn } from '../ui/DataGrid';

type Tree = {
  id: string;
  kind: string;
  street: string;
  planted: number;
  height: number;
  shade: number | undefined;
  checked: string;
};

const kinds = ['Field maple', 'Silver birch', 'Hornbeam', 'Small-leaved lime', 'Rowan', 'Holm oak'];
const streets = ['Mill Lane', 'Harbor Road', 'Orchard Street', 'Quay Walk', 'North Parade'];
const trees: Tree[] = Array.from({ length: 10_000 }, (_, at) => ({
  id: `T-${10_001 + at}`,
  kind: kinds[(at * 7) % kinds.length]!,
  street: `${1 + ((at * 13) % 180)} ${streets[(at * 3) % streets.length]!}`,
  planted: 1950 + ((at * 17) % 75),
  height: 2 + ((at * 37) % 210) / 10,
  shade: at % 11 === 4 ? undefined : ((at * 29) % 96) / 100,
  checked: ['Healthy', 'Healthy', 'Watch', 'Healthy', 'Prune'][at % 5]!,
}));

const columns: GridColumn<Tree>[] = [
  { id: 'id', name: 'Tree', value: (tree) => tree.id, width: 120 },
  { id: 'kind', name: 'Kind', value: (tree) => tree.kind, width: 168 },
  { id: 'street', name: 'Street', value: (tree) => tree.street, width: 184 },
  { id: 'planted', name: 'Planted', value: (tree) => String(tree.planted), width: 112 },
  { id: 'checked', name: 'Last check', value: (tree) => tree.checked, width: 128 },
  { id: 'shade', name: 'Shade', kind: 'percent', value: (tree) => tree.shade, width: 112 },
  { id: 'height', name: 'Height in m', kind: 'number', value: (tree) => tree.height, width: 136 },
];

export default function Example() {
  return (
    <DataGrid
      label="Street trees"
      columns={columns}
      rows={trees}
      idOf={(tree) => tree.id}
      height={440}
    />
  );
}

const few = trees.slice(0, 5);

export function RowsThatOpen() {
  const [opened, setOpened] = useState('');
  return (
    <>
      <DataGrid
        label="Trees to prune"
        columns={columns}
        rows={few}
        idOf={(tree) => tree.id}
        onOpen={setOpened}
        dense
      />
      {opened && <p>{opened} opens on its own page.</p>}
    </>
  );
}
