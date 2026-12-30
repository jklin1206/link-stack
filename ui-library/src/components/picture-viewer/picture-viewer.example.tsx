import { useState } from 'react';
import { CardGrid } from '../card-grid/CardGrid';
import { PictureCard } from '../picture-card/PictureCard';
import { PictureViewer } from './PictureViewer';

const picture = (ground: string, ink: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" fill="${ink}"><rect width="1280" height="720" fill="${ground}"/>${shape}</svg>`,
  )}`;
const pictures = [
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

export default function Example() {
  const [open, setOpen] = useState<string>();
  return (
    <>
      <CardGrid
        label="Pictures"
        from={200}
        items={pictures.map((each) => ({
          id: each.id,
          card: <PictureCard {...each} onOpen={() => setOpen(each.id)} />,
        }))}
      />
      <PictureViewer pictures={pictures} open={open} onOpen={setOpen} />
    </>
  );
}
