import { useState } from 'react';
import { BulkBar } from './BulkBar';
import { Button } from '../../base/Controls';

export default function Example() {
  const [count, setCount] = useState(3);
  if (!count) {
    return (
      <Button quiet onClick={() => setCount(3)}>
        Choose 3 rows
      </Button>
    );
  }
  return (
    <BulkBar
      count={count}
      {...(count < 148 && { all: { total: 148, onChoose: () => setCount(148) } })}
      onClear={() => setCount(0)}
      actions={[
        { label: 'Approve', onPress: () => new Promise((done) => setTimeout(done, 700)) },
        { label: 'Assign', quiet: true, onPress: () => {} },
        { label: 'Export', quiet: true, icon: 'download', onPress: () => {} },
        { label: 'Archive', quiet: true, onPress: () => {} },
      ]}
    />
  );
}
