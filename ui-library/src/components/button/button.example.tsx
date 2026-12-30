import { useState } from 'react';
import { Button } from '../../base/Controls';

export default function Example() {
  const [isBusy, setBusy] = useState(false);
  const send = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 1200);
  };
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button quiet>Save draft</Button>
      <Button busy={isBusy} onClick={send}>
        Send order
      </Button>
    </div>
  );
}

export function WithIcon() {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button icon="add">New order</Button>
      <Button quiet icon="download">
        Download
      </Button>
    </div>
  );
}

export function LastStepOfDelete() {
  return <Button danger>Delete order</Button>;
}

export function CannotBePressed() {
  return <Button disabled>Send order</Button>;
}

export function SaysWhyItIsOff() {
  return <Button reason="Choose a supplier first">Send order</Button>;
}

export function CountsFirst() {
  const [count, setCount] = useState<number>();
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button quiet onClick={() => setCount(3)}>
        Count
      </Button>
      <Button room="Release 888 berths" busy={count === undefined}>
        {count === undefined ? 'Release berths' : `Release ${count} berths`}
      </Button>
    </div>
  );
}
