import { AcceptInviteScreen } from '../ui/AcceptInviteScreen';

export default function Example() {
  return (
    <AcceptInviteScreen
      brand="Meridian Billing"
      invite={{
        workspace: 'Meridian Studio',
        from: 'Dana Reyes',
        email: 'sam@meridian.example',
        role: 'Bookkeeper',
      }}
      onAccept={() => new Promise<void>((done) => setTimeout(done, 600))}
      onDecline={() => {}}
    />
  );
}

export function OldInvite() {
  return <AcceptInviteScreen brand="Meridian Billing" onAccept={() => {}} onDecline={() => {}} />;
}
