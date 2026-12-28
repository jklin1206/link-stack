import { useState } from 'react';
import { PeopleScreen } from '../ui/PeopleScreen';
const wait = () => new Promise<void>((done) => setTimeout(done, 500));

const menu = {
  title: 'Harbor Tooling',
  current: 'people',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Workspace',
      items: [
        { id: 'people', label: 'People', icon: 'users' as const },
        { id: 'plan', label: 'Plan and bills', icon: 'card' as const },
      ],
    },
  ],
  foot: 'Dana Reyes',
};
const start = [
  {
    id: '1',
    name: 'Dana Reyes',
    line: 'dana@example.com',
    role: 'Owner',
    locked: 'The only owner',
  },
  { id: '2', name: 'Sam Ortiz', line: 'sam@example.com', role: 'Can approve' },
  { id: '3', name: 'Lee Park', line: 'lee@example.com', role: 'Can look' },
  { id: '4', name: 'Order agent', agent: true, line: 'Orders and quotes', role: 'Asks first' },
];

export default function Example() {
  const [people, setPeople] = useState(start);
  const [waiting, setWaiting] = useState([
    { id: 'kim@example.com', email: 'kim@example.com', line: 'Asked on Jan 12' },
  ]);
  const roles = ['Owner', 'Can approve', 'Asks first', 'Can look'];
  return (
    <PeopleScreen
      menu={menu}
      seats={{ label: 'Seats', used: people.length + waiting.length, limit: 12, unit: 'seats' }}
      people={{
        people,
        roles,
        onChange: async (id, role) => {
          await wait();
          setPeople((old) =>
            old.map((person) => (person.id === id ? { ...person, role } : person)),
          );
        },
        onRemove: (id) => setPeople((old) => old.filter((person) => person.id !== id)),
      }}
      invite={{
        roles: roles.slice(1).map((role) => ({ value: role, label: role })),
        defaultRole: 'Can look',
        onInvite: async (emails) => {
          await wait();
          setWaiting((old) => [
            ...old,
            ...emails.map((email) => ({ id: email, email, line: 'Asked just now' })),
          ]);
        },
      }}
      waiting={waiting}
      onAgain={async (id) => {
        await wait();
        setWaiting((old) =>
          old.map((each) => (each.id === id ? { ...each, line: 'Sent again' } : each)),
        );
      }}
      onCancel={(id) => setWaiting((old) => old.filter((each) => each.id !== id))}
    />
  );
}
