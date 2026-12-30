import { useState } from 'react';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { PublicFrame } from './PublicFrame';
import { SearchField } from '../search-field/SearchField';

export default function Example() {
  const [place, setPlace] = useState('ideas');
  const [search, setSearch] = useState('');
  const places = [
    { id: 'ideas', label: 'Ideas' },
    { id: 'roadmap', label: 'Roadmap' },
    { id: 'changelog', label: 'Changelog' },
    { id: 'help', label: 'Help' },
  ];
  return (
    <PublicFrame
      brand={{ name: 'Northwind Field Services' }}
      places={places}
      current={place}
      onOpen={setPlace}
      accent="#6b3fd4"
      search={<SearchField placeholder="Search" value={search} onChange={setSearch} />}
      actions={<Button>Sign in</Button>}
      footer={{ links: [{ label: 'Privacy' }, { label: 'Terms' }] }}
    >
      <EmptyState icon="file" title={places.find((each) => each.id === place)!.label} />
    </PublicFrame>
  );
}
