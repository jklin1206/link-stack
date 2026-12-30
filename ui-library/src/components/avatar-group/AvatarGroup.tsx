'use client';
import { Avatar } from '../avatar/Avatar';
import { Tooltip } from '../tooltip/Tooltip';
import './AvatarGroup.css';

export type AvatarGroupProps = {
  people: {
    name: string;
    src?: string;
    /** Opens the person. The circle is then a link. */
    href?: string;
  }[];
  /** How many show before "+3". */
  max?: number;
  /** How many there are, when `people` holds only the first of them. */
  total?: number;
  size?: 'normal' | 'large';
};

const mostNames = 10;

export function AvatarGroup({ people, max = 4, total, size = 'normal' }: AvatarGroupProps) {
  const count = Math.max(total ?? 0, people.length);
  const shown = count > max ? people.slice(0, max - 1) : people;
  const rest = count - shown.length;
  const namesOf = (from: AvatarGroupProps['people'], most = from.length) => {
    const unnamed = count - people.length + Math.max(0, from.length - most);
    return from
      .slice(0, most)
      .map((person) => person.name)
      .concat(unnamed > 0 ? `${unnamed} more` : [])
      .join(', ');
  };
  const names = namesOf(people);
  const others = namesOf(people.slice(shown.length), mostNames);
  const look = {
    className: 'part-box part-avatar-group',
    'data-size': size === 'large' ? size : undefined,
  };
  if (people.some(({ href }) => href)) {
    return (
      <ul {...look} aria-label="People">
        {shown.map(({ href, ...person }, at) => (
          <li key={`${at} ${person.name}`}>
            <Tooltip text={person.name}>
              {href ? (
                <a href={href} aria-label={person.name}>
                  <Avatar size={size} {...person} />
                </a>
              ) : (
                <span>
                  <Avatar label size={size} {...person} />
                </span>
              )}
            </Tooltip>
          </li>
        ))}
        {rest > 0 && (
          <li className="part-rest">
            {people.length > shown.length ? (
              <Tooltip text={others} onPress>
                <button type="button" aria-label={`${rest} more: ${others}`}>
                  +{rest}
                </button>
              </Tooltip>
            ) : (
              <>
                <span aria-hidden="true">+{rest}</span>
                <span className="part-hidden">{rest} more</span>
              </>
            )}
          </li>
        )}
      </ul>
    );
  }
  return (
    <span {...look} role="img" aria-label={names} title={names}>
      {shown.map((each) => {
        const { href: _, ...person } = each;
        return <Avatar key={person.name} size={size} {...person} />;
      })}
      {rest > 0 && <span className="part-rest">+{rest}</span>}
    </span>
  );
}
