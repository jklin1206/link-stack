import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Toaster, useToast } from './Toaster';

function Order() {
  const [isSent, setSent] = useState(false);
  const toast = useToast();
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button
        disabled={isSent}
        onClick={() => {
          setSent(true);
          toast({
            text: 'Order sent to Harbor Tooling',
            about: 'order 4021',
            action: { label: 'Undo', onPress: () => setSent(false) },
          });
        }}
      >
        Send order
      </Button>
      <Button quiet onClick={() => toast({ text: 'prices.csv did not upload', tone: 'bad' })}>
        Fail
      </Button>
      <Button
        quiet
        onClick={() =>
          toast.during(new Promise((done) => setTimeout(done, 1500)), {
            working: 'Sending 12 orders',
            done: () => ({ text: '12 orders sent' }),
            about: 'all orders',
          })
        }
      >
        Send all
      </Button>
    </div>
  );
}

export default function Example() {
  return (
    <Toaster>
      <Order />
    </Toaster>
  );
}
