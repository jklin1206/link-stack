import { InvitePeople } from '../ui/InvitePeople';

export default function Example() {
  return (
    <InvitePeople
      defaultRole="viewer"
      roles={[
        { value: 'viewer', label: 'Viewer', line: 'Sees orders and invoices' },
        { value: 'buyer', label: 'Buyer', line: 'Makes and changes orders' },
        { value: 'owner', label: 'Owner', line: 'Does everything' },
      ]}
      onInvite={() => new Promise((done) => setTimeout(done, 600))}
    />
  );
}
