import { useState } from 'react';
import { Reactions } from '../ui/Reactions';

const all = [
  { id: 'up', label: 'Useful', icon: 'thumbUp' as const, count: 24 },
  { id: 'love', label: 'Love it', icon: 'heart' as const, count: 7 },
  { id: 'spark', label: 'At last', icon: 'spark' as const, count: 0 },
  { id: 'rocket', label: 'Ship more', icon: 'rocket' as const, count: 0 },
];

export default function Example() {
  const [mine, setMine] = useState<string[]>(['up']);
  return (
    <Reactions
      addable
      reactions={all.map((each) => ({
        ...each,
        mine: mine.includes(each.id),
        count: each.count + Number(mine.includes(each.id)),
      }))}
      onReact={(id, on) =>
        setMine((old) => (on ? [...old, id] : old.filter((each) => each !== id)))
      }
    />
  );
}
