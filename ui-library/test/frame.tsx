import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppFrame } from '../src/components/app-frame/AppFrame';
import { Breadcrumb } from '../src/components/breadcrumb/Breadcrumb';
import { Button } from '../src/base/Controls';
import { FilterBar } from '../src/components/filter-bar/FilterBar';
import { FilterChips } from '../src/components/filter-chips/FilterChips';
import { PublicFrame } from '../src/components/public-frame/PublicFrame';
import { RecordHeader } from '../src/components/record-header/RecordHeader';
import { SaveBar } from '../src/components/save-bar/SaveBar';
import { Tabs } from '../src/components/tabs/Tabs';
import { TopBar } from '../src/components/top-bar/TopBar';
import { ViewTabs } from '../src/components/view-tabs/ViewTabs';

// The frames filling a window, with more in them than fits.
const ask = new URLSearchParams(location.search);
const none = () => {};
const title = 'Spring seedling orders for the allotments along the north harbour wall';
const names = [
  'Loaves',
  'Pastries',
  'Cakes',
  'Sourdough starters',
  'Flour and grain',
  'Deliveries',
  'Allergens',
  'Seasonal specials',
];
const items = names.map((label) => ({ value: label, label, count: 12 }));
const paragraphs = Array.from({ length: 30 }, (_, at) => <p key={at}>Row {at + 1} of the list</p>);

function Rows() {
  const [tab, setTab] = useState('Loaves');
  const [chips, setChips] = useState<string[]>([]);
  const [view, setView] = useState('Loaves');
  const [filters, setFilters] = useState<Record<string, string[]>>({
    a: ['Loaves'],
    b: ['Cakes'],
    c: ['Deliveries'],
  });
  const [changes, setChanges] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setTab('Seasonal specials')}>
        Choose the last tab
      </button>
      <Tabs
        label="Shelves"
        value={tab}
        // A slow app: the new value comes a second after the press.
        onChange={(next) =>
          ask.has('slow')
            ? new Promise<void>((done) =>
                setTimeout(() => {
                  setTab(next);
                  done();
                }, 1000),
              )
            : setTab(next)
        }
        tabs={names.map((name) => ({
          id: name,
          label: name,
          content: `${name} on the shelf`,
          ...(name === 'Pastries' && { href: '/pastries' }),
        }))}
      />
      <ViewTabs
        views={names.map((name) => ({ id: name, name }))}
        current={view}
        onOpen={setView}
        changed={false}
        onUpdate={none}
        onSave={none}
        onRemove={none}
      />
      <FilterChips label="Kind" options={items} values={chips} onChange={setChips} />
      <FilterBar
        filters={['a', 'b', 'c'].map((id, at) => ({
          id,
          name: ['Shelf', 'Baker', 'Route'][at]!,
          options: items,
        }))}
        values={filters}
        onChange={setFilters}
      />
      <Button onClick={() => setChanges(changes + 1)}>Change a field</Button>
      {paragraphs}
      <input aria-label="Note" />
      <span className="part-hidden">read aloud only</span>
      <SaveBar count={changes} onSave={none} onDiscard={() => setChanges(0)} />
    </>
  );
}

function App() {
  const [at, setAt] = useState('orders');
  return (
    <AppFrame
      tabs={['orders', 'bakes', 'stock']}
      menu={{
        title: 'Corner Bakery and Tea Room on the Quay',
        current: at,
        onOpen: setAt,
        groups: [
          {
            items: [
              { id: 'orders', label: 'Orders', icon: 'package', count: 3 },
              { id: 'bakes', label: 'Bakes', icon: 'calendar', count: 1, urgent: true },
              { id: 'stock', label: 'Stock', icon: 'list', href: '/stock' },
              { id: 'people', label: 'People', icon: 'users', count: 2, urgent: true },
            ],
          },
        ],
      }}
    >
      <TopBar title={at === 'orders' ? title : at} />
      <Rows />
    </AppFrame>
  );
}

function Public() {
  const [at, setAt] = useState('loans');
  const places = ['Catalogue', 'Opening hours', 'Reading rooms', 'Events', 'Loans'].map(
    (label) => ({
      id: label.toLowerCase(),
      label,
    }),
  );
  return (
    <PublicFrame brand={{ name: 'Harbour Library' }} places={places} current={at} onOpen={setAt}>
      <h1>{places.find((place) => place.id === at)?.label ?? at}</h1>
      {paragraphs}
      <span className="part-hidden">read aloud only</span>
    </PublicFrame>
  );
}

function Header() {
  return (
    <div style={{ padding: 16 }}>
      <Breadcrumb
        items={[
          { label: 'Beds', href: '/beds' },
          { label: 'A', href: '/beds/a' },
          { label: 'Row 3' },
        ]}
      />
      <RecordHeader
        title={title}
        status={{ text: 'Needs you', tone: 'you' }}
        facts={['Gate Nursery', '$210']}
        onBack={none}
        more={[{ label: 'Print', onPress: none }]}
      >
        <Button quiet>Ask the grower</Button>
        <Button>Send order</Button>
      </RecordHeader>
    </div>
  );
}

const Case = { app: App, public: Public, header: Header }[ask.get('case') ?? 'app'] ?? App;
createRoot(document.getElementById('root')!).render(<Case />);
