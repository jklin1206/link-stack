import { useState } from 'react';
import { Button } from '../../base/Controls';
import { SettleIn } from './SettleIn';
import { Skeleton } from '../skeleton/Skeleton';

const suppliers = [
  ['Harbor Tooling', '12 quotes'],
  ['Kestrel Supply', '19 quotes'],
  ['Voltra', '26 quotes'],
  ['Hallam', '33 quotes'],
];

export default function Example() {
  const [isLoading, setLoading] = useState(false);
  const load = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 700);
  };
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start', width: '100%' }}>
      <div style={{ width: '100%', minHeight: 176 }}>
        {isLoading ? (
          <Skeleton shape="rows" count={4} label="Loading the suppliers" />
        ) : (
          <SettleIn list="Suppliers">
            {suppliers.map(([name, quotes]) => (
              <li
                key={name}
                style={{
                  display: 'flex',
                  gap: 16,
                  justifyContent: 'space-between',
                  padding: '12px 0',
                  boxShadow: 'inset 0 -1px var(--part-line)',
                }}
              >
                <span>{name}</span>
                <span style={{ color: 'var(--part-mute)' }}>{quotes}</span>
              </li>
            ))}
          </SettleIn>
        )}
      </div>
      <Button quiet onClick={load}>
        Load again
      </Button>
    </div>
  );
}
