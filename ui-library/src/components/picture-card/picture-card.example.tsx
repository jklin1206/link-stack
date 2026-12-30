import { useState } from 'react';
import { Button } from '../../base/Controls';
import { PictureCard } from './PictureCard';

const picture = (ground: string, ink: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" fill="${ink}"><rect width="1280" height="720" fill="${ground}"/>${shape}</svg>`,
  )}`;
const loaf = {
  id: 'oat',
  title: 'Oat loaf',
  line: 'Breads',
  src: picture(
    '#f3e3c3',
    '#a8672a',
    '<ellipse cx="640" cy="400" rx="360" ry="170"/><path d="M420 330l70 130M600 300l70 150M780 300l70 130" stroke="#f3e3c3" stroke-width="22" stroke-linecap="round"/>',
  ),
};

export default function Example() {
  const [said, setSaid] = useState('');
  return (
    <div style={{ display: 'grid', gap: 16, width: '100%', maxWidth: 360 }}>
      <PictureCard
        {...loaf}
        onOpen={() => setSaid('Oat loaf is open')}
        actions={
          <Button quiet onClick={() => setSaid('Oat loaf is in the order')}>
            Add to order
          </Button>
        }
      />
      <span role="status" style={{ minHeight: 20 }}>
        {said}
      </span>
    </div>
  );
}
