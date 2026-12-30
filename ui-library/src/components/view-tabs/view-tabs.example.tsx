import { useState } from 'react';
import { FilterBar } from '../filter-bar/FilterBar';
import { Toaster, useToast } from '../toast/Toaster';
import { ViewTabs } from './ViewTabs';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));
type View = { id: string; name: string; own?: boolean; values: Record<string, string[]> };
const start: View[] = [
  { id: 'all', name: 'All orders', values: {} },
  { id: 'late', name: 'Late', values: { state: ['late'] } },
  { id: 'mine', name: 'Dayton this week', own: true, values: { site: ['dayton'] } },
];

function Orders() {
  const toast = useToast();
  const [views, setViews] = useState(start);
  const [current, setCurrent] = useState('mine');
  const [values, setValues] = useState<View['values']>({ site: ['dayton'], state: ['late'] });
  const saved = views.find((view) => view.id === current)?.values;
  const open = (id: string) => {
    setCurrent(id);
    setValues(views.find((view) => view.id === id)?.values ?? {});
  };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ViewTabs
        views={views}
        current={current}
        onOpen={open}
        changed={JSON.stringify(saved) !== JSON.stringify(values)}
        onUpdate={async () => {
          await wait();
          setViews((old) => old.map((view) => (view.id === current ? { ...view, values } : view)));
        }}
        onSave={async (name) => {
          await wait();
          const id = `own-${name}`;
          setViews((old) => [...old, { id, name, own: true, values }]);
          setCurrent(id);
        }}
        onRemove={(id) => {
          const before = views;
          setViews(views.filter((view) => view.id !== id));
          toast({
            text: `${views.find((view) => view.id === id)?.name} is deleted`,
            action: { label: 'Undo', onPress: () => setViews(before) },
          });
          open('all');
        }}
      />
      <FilterBar
        values={values}
        onChange={setValues}
        filters={[
          {
            id: 'site',
            name: 'Site',
            options: [
              { value: 'dayton', label: 'Dayton' },
              { value: 'reno', label: 'Reno' },
            ],
          },
          {
            id: 'state',
            name: 'State',
            many: true,
            options: [
              { value: 'late', label: 'Late' },
              { value: 'sent', label: 'Sent' },
            ],
          },
        ]}
      />
    </div>
  );
}

export default function Example() {
  return (
    <Toaster>
      <Orders />
    </Toaster>
  );
}
