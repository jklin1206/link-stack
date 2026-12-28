import { useState } from 'react';
import { PermissionTable } from '../ui/PermissionTable';

const start = [
  {
    id: '1',
    name: 'Dana Reyes',
    line: 'dana@example.com',
    role: 'Owner',
    locked: 'The only owner',
  },
  { id: '2', name: 'Lee Park', line: 'lee@example.com', role: 'Buyer' },
  { id: '3', name: 'Buying agent', agent: true, line: 'Orders under $500', role: 'Buyer' },
];

export default function Example() {
  const [people, setPeople] = useState(start);
  return (
    <PermissionTable
      people={people}
      roles={['Owner', 'Buyer', 'Viewer']}
      onChange={(id, role) =>
        setPeople(people.map((person) => (person.id === id ? { ...person, role } : person)))
      }
      onRemove={(id) => setPeople(people.filter((person) => person.id !== id))}
    />
  );
}
