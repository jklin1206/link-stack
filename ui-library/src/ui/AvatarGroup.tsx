'use client';
import { Avatar } from './Avatar';
import './AvatarGroup.css';

export type AvatarGroupProps = {
  people: { name: string; src?: string }[];
  /** How many show before "+3". */
  max?: number;
};

export function AvatarGroup({ people, max = 4 }: AvatarGroupProps) {
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  const rest = people.length - shown.length;
  const names = people.map((person) => person.name).join(', ');
  return (
    <span className="part-box part-avatar-group" role="img" aria-label={names} title={names}>
      {shown.map((person) => (
        <Avatar key={person.name} {...person} />
      ))}
      {rest > 0 && <span className="part-rest">+{rest}</span>}
    </span>
  );
}
