import { useState } from 'react';
import { AccessKeys } from '../ui/AccessKeys';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));

export default function Example() {
  const [keys, setKeys] = useState([
    { id: '1', name: 'Warehouse scanner', end: '7f2c', line: 'Used today' },
    { id: '2', name: 'Old report', end: 'a91d', line: 'Not used since Oct 3' },
  ]);
  return (
    <AccessKeys
      keys={keys}
      onMake={async (name) => {
        await wait();
        const secret = 'example_not_a_real_key_52be';
        setKeys((old) => [
          { id: String(Date.now()), name, end: '52be', line: 'Not used yet' },
          ...old,
        ]);
        return secret;
      }}
      onRevoke={(id) => setKeys((old) => old.filter((key) => key.id !== id))}
    />
  );
}
