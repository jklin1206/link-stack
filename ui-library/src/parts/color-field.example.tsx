import { useState } from 'react';
import { ColorField } from '../ui/ColorField';

const saved = [
  { name: 'Pine', value: '#1f6f54' },
  { name: 'Lake', value: '#2b59c3' },
  { name: 'Clay', value: '#b4532a' },
  { name: 'Heather', value: '#8a5a9e' },
  { name: 'Slate', value: '#4a5560' },
];

export default function Example() {
  const [color, setColor] = useState('#2b59c3');
  return (
    <ColorField
      label="Trail color"
      value={color}
      onChange={setColor}
      saved={saved}
      hint="Hikers see it on the map and on the posts."
    />
  );
}
