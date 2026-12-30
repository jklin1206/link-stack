import { useState } from 'react';
import { BulkResult } from './BulkResult';
import { Button } from '../../base/Controls';

const start = [
  { id: '4021', name: 'Order 4021', why: 'Harbor Tooling has no email' },
  { id: '4027', name: 'Order 4027', why: 'The price changed since the quote' },
];

export default function Example() {
  const [failed, setFailed] = useState(start);
  const [isOpen, setOpen] = useState(true);
  if (!isOpen) {
    return (
      <Button
        quiet
        onClick={() => {
          setFailed(start);
          setOpen(true);
        }}
      >
        Send 40 orders
      </Button>
    );
  }
  return (
    <BulkResult
      done={`${40 - failed.length} orders sent`}
      failed={failed}
      onRetry={async () => {
        await new Promise((done) => setTimeout(done, 500));
        setFailed((old) => old.slice(0, 1));
      }}
      onDismiss={() => setOpen(false)}
    />
  );
}
