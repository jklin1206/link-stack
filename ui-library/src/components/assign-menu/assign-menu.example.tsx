import { useState } from 'react';
import { Failure } from '../../base/useTasks';
import { AssignMenu } from './AssignMenu';

export default function Example() {
  const [owner, setOwner] = useState<string | undefined>('noor');
  return (
    <AssignMenu
      me="dana"
      value={owner}
      onChange={setOwner}
      people={[
        { id: 'noor', name: 'Noor Haddad', hint: '7 open' },
        { id: 'dana', name: 'Dana Reyes', hint: '4 open' },
        { id: 'theo', name: 'Theo Lindqvist', hint: '2 open' },
      ]}
    />
  );
}

/** A save that fails: the old owner comes back, with the reason beside it. */
export function NotSaved() {
  return (
    <AssignMenu
      value="noor"
      people={[
        { id: 'noor', name: 'Noor Haddad' },
        { id: 'theo', name: 'Theo Lindqvist' },
      ]}
      onChange={async () => {
        await new Promise((done) => setTimeout(done, 600));
        throw new Failure('Theo is away this week.');
      }}
    />
  );
}
