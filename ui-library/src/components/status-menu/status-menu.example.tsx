import { useState } from 'react';
import { Failure } from '../../base/useTasks';
import { StatusMenu } from './StatusMenu';

export default function Example() {
  const [status, setStatus] = useState('open');
  return <StatusMenu value={status} onChange={setStatus} />;
}

/** A save that fails: the old status comes back, with the reason beside it. */
export function NotSaved() {
  return (
    <StatusMenu
      value="open"
      onChange={async () => {
        await new Promise((done) => setTimeout(done, 600));
        throw new Failure('The harbor office is closed. Try after 8.');
      }}
    />
  );
}
