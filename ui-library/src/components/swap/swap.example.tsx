import { useRef, useState } from 'react';
import { Button } from '../../base/Controls';
import { Skeleton } from '../skeleton/Skeleton';
import { Swap } from './Swap';

const berths = [
  { id: '1', name: 'Berth 1', boat: 'Marigold', wait: 0 },
  { id: '2', name: 'Berth 2', boat: 'Sea Holly', wait: 0 },
  { id: '3', name: 'Berth 3', boat: 'Kittiwake', wait: 900 },
];

export default function Example() {
  const [open, setOpen] = useState('1');
  const [loaded, setLoaded] = useState(['1', '2']);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const at = berths.findIndex((each) => each.id === open);
  const berth = berths[at]!;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const go = (index: number) => {
    const to = berths[index]!;
    setDirection(index < at ? 'back' : 'forward');
    setOpen(to.id);
    clearTimeout(timer.current);
    if (to.wait) timer.current = setTimeout(() => setLoaded((old) => [...old, to.id]), to.wait);
  };
  return (
    <div style={{ display: 'grid', gap: 16, width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {berths.map((each, index) => (
          <Button key={each.id} quiet aria-pressed={each.id === open} onClick={() => go(index)}>
            {each.name}
          </Button>
        ))}
      </div>
      <div style={{ height: 240, overflow: 'auto' }}>
        <Swap place={open} ready={loaded.includes(open)} direction={direction} label="Loading">
          {loaded.includes(open) ? (
            <div style={{ display: 'grid', gap: 8, padding: 4 }}>
              <h3>
                {berth.name}: {berth.boat}
              </h3>
              {Array.from({ length: 14 }, (_, day) => (
                <p key={day}>
                  Jan {14 - day}: {berth.boat} {day % 2 ? 'went out' : 'came in'}
                </p>
              ))}
              <Button quiet onClick={() => go((at + 1) % berths.length)}>
                Next berth
              </Button>
            </div>
          ) : (
            <Skeleton count={5} />
          )}
        </Swap>
      </div>
    </div>
  );
}
