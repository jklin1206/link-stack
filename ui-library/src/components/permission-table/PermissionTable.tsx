'use client';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Problem } from '../../base/Controls';
import { Menu } from '../menu/Menu';
import { useTasks } from '../../base/useTasks';
import './PermissionTable.css';

export type PermissionTableProps = {
  people: {
    id: string;
    name: string;
    agent?: boolean;
    /** An email, or what the agent works on. */
    line: string;
    role: string;
    /** Why the role cannot change, such as "The only owner". */
    locked?: string;
  }[];
  roles: string[];
  onChange: (id: string, role: string) => void | Promise<void>;
  onRemove: (id: string) => void | Promise<void>;
};

export function PermissionTable({ people, roles, onChange, onRemove }: PermissionTableProps) {
  const { isBusy, failure, run } = useTasks();
  return (
    <ul className="part-panel part-people" aria-label="People and roles">
      {people.map((person) => (
        <li key={person.id}>
          <Avatar name={person.name} {...(person.agent && { agent: true })} />
          <span>
            <strong>{person.name}</strong>
            <span>{person.line}</span>
          </span>
          {person.locked ? (
            <span className="part-locked" title={person.locked}>
              {person.role}
              <Icon name="lock" />
              <span className="part-hidden">{person.locked}</span>
            </span>
          ) : (
            <Menu
              align="end"
              trigger={
                <Button
                  quiet
                  busy={isBusy(person.id)}
                  aria-label={`${person.name}: ${person.role}`}
                >
                  {person.role}
                </Button>
              }
              items={[
                ...roles.map((role) => ({
                  label: role,
                  checked: role === person.role,
                  onPress: () => {
                    if (role !== person.role) void run(person.id, () => onChange(person.id, role));
                  },
                })),
                'line' as const,
                {
                  label: 'Remove',
                  danger: true,
                  onPress: () => void run(person.id, () => onRemove(person.id)),
                },
              ]}
            />
          )}
          {failure(person.id) && <Problem>{failure(person.id)}</Problem>}
        </li>
      ))}
    </ul>
  );
}
