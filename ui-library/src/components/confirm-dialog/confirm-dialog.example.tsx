import { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { Button } from '../../base/Controls';

export default function Example() {
  const [isDeleted, setDeleted] = useState(false);
  if (isDeleted) {
    return (
      <Button quiet onClick={() => setDeleted(false)}>
        Start again
      </Button>
    );
  }
  return (
    <ConfirmDialog
      danger
      trigger={<Button quiet>Delete order</Button>}
      title="Delete Order 4021?"
      line="Harbor Tooling gets a message that it is cancelled. This cannot be undone."
      action="Delete order"
      onConfirm={() => setDeleted(true)}
    />
  );
}

export function TypeTheName() {
  return (
    <ConfirmDialog
      danger
      trigger={<Button quiet>Delete workspace</Button>}
      title="Delete Harbor Tooling?"
      line="All 2,148 orders and 12 people lose this workspace. This cannot be undone."
      typed="Harbor Tooling"
      action="Delete workspace"
      onConfirm={() => {}}
    />
  );
}

export function ShowsWhatHappens() {
  const [count, setCount] = useState<number>();
  const [isSent, setSent] = useState(false);
  return (
    <ConfirmDialog
      trigger={<Button quiet>{isSent ? 'Notice sent' : 'Send closing notice'}</Button>}
      onOpenChange={(open) => open && setTimeout(() => setCount(84), 1200)}
      title="Send the closing notice?"
      line="The garden closes at 16:00 from Monday."
      summary={[
        { label: 'To', value: 'Members of the garden' },
        { label: 'How many', value: count },
      ]}
      ready={count !== undefined}
      reason="Counting the members"
      action="Send notice"
      onConfirm={() => setSent(true)}
    />
  );
}
