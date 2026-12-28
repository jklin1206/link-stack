import { AvatarGroup } from '../ui/AvatarGroup';

const people = ['Dana Reyes', 'Lee Park', 'Sam Okafor', 'Ira Holt', 'Noor Aziz', 'Max Lind'];

export default function Example() {
  return <AvatarGroup people={people.map((name) => ({ name }))} />;
}
