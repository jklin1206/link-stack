import { AvatarGroup } from './AvatarGroup';

const people = ['Dana Reyes', 'Lee Park', 'Sam Okafor', 'Ira Holt', 'Noor Aziz', 'Max Lind'];

export default function Example() {
  return <AvatarGroup people={people.map((name) => ({ name }))} />;
}

export function LargeWithLinks() {
  return (
    <AvatarGroup
      size="large"
      max={5}
      total={10}
      people={people.map((name) => ({ name, href: '#avatar-group' }))}
    />
  );
}
