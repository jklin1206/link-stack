import { useState } from 'react';
import { CardGrid } from './CardGrid';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { PictureCard } from '../picture-card/PictureCard';
import { PictureViewer } from '../picture-viewer/PictureViewer';
import { SearchField } from '../search-field/SearchField';
import { SegmentedControl } from '../segmented-control/SegmentedControl';

const picture = (ground: string, ink: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" fill="${ink}"><rect width="1280" height="720" fill="${ground}"/>${shape}</svg>`,
  )}`;
const pictures = [
  {
    id: 'oat',
    title: 'Oat loaf',
    line: 'Breads',
    src: picture(
      '#f3e3c3',
      '#a8672a',
      '<ellipse cx="640" cy="400" rx="360" ry="170"/><path d="M420 330l70 130M600 300l70 150M780 300l70 130" stroke="#f3e3c3" stroke-width="22" stroke-linecap="round"/>',
    ),
  },
  {
    id: 'seed',
    title: 'Seed rolls',
    line: 'Breads',
    src: picture(
      '#d9e4d0',
      '#5b6f3a',
      '<circle cx="380" cy="380" r="130"/><circle cx="640" cy="380" r="130"/><circle cx="900" cy="380" r="130"/>',
    ),
  },
  {
    id: 'berry',
    title: 'Berry tart',
    line: 'Cakes',
    src: picture(
      '#fbdde1',
      '#a3274a',
      '<circle cx="640" cy="370" r="230"/><circle cx="560" cy="310" r="46" fill="#fbdde1"/><circle cx="710" cy="330" r="46" fill="#fbdde1"/><circle cx="630" cy="450" r="46" fill="#fbdde1"/>',
    ),
  },
  {
    id: 'lemon',
    title: 'Lemon slice',
    line: 'Cakes',
    src: picture(
      '#fff0a8',
      '#c98a00',
      '<path d="M380 520V260l520 130v130z"/><path d="M380 390l520 65" stroke="#fff0a8" stroke-width="20"/>',
    ),
  },
  {
    id: 'mint',
    title: 'Mint box',
    line: 'Boxes',
    src: picture(
      '#cfe9e4',
      '#14574c',
      '<rect x="400" y="230" width="480" height="320" rx="24"/><path d="M640 230v320M400 340h480" stroke="#cfe9e4" stroke-width="26"/>',
    ),
  },
  {
    id: 'navy',
    title: 'Night box',
    line: 'Boxes',
    src: picture(
      '#1d2a4d',
      '#f2c14e',
      '<rect x="400" y="230" width="480" height="320" rx="24"/><circle cx="640" cy="390" r="70" fill="#1d2a4d"/>',
    ),
  },
];
const kinds = ['All', 'Breads', 'Cakes', 'Boxes'].map((kind) => ({ value: kind, label: kind }));

export default function Example() {
  const [kind, setKind] = useState('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string>();
  const found = pictures.filter(
    ({ title, line }) =>
      (kind === 'All' || line === kind) &&
      `${title} ${line}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const clear = () => {
    setKind('All');
    setQuery('');
  };
  return (
    <div className="part-box" style={{ display: 'grid', gap: 24, width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
        <SegmentedControl label="Kind" options={kinds} value={kind} onChange={setKind} />
        <div style={{ flex: '0 1 240px' }}>
          <SearchField
            placeholder="Search the bakery"
            value={query}
            onChange={setQuery}
            count={found.length}
          />
        </div>
      </div>
      {found.length ? (
        <CardGrid
          label="The bakery"
          from={220}
          items={found.map((each) => ({
            id: each.id,
            card: <PictureCard {...each} onOpen={() => setOpen(each.id)} />,
          }))}
        />
      ) : (
        <EmptyState kind="no-match" title="Nothing matches">
          <Button quiet onClick={clear}>
            Show all
          </Button>
        </EmptyState>
      )}
      <PictureViewer pictures={found} open={open} onOpen={setOpen} />
    </div>
  );
}
