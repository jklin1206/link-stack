'use client';
import { Avatar as Base } from '@base-ui/react/avatar';
import { Icon } from '../../base/Controls';
import './Avatar.css';

export type AvatarProps = {
  name: string;
  src?: string;
  /** Shows the agent's mark in place of initials. */
  agent?: boolean;
  size?: 'small' | 'normal' | 'large';
  /** Leave it out when the name is beside it. */
  label?: boolean;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');

/** The same name always gets the same of six soft colors, so people are easy to tell apart in a list. */
const hueOf = (name: string) =>
  ([...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 9973, 7) % 6) + 1;

export function Avatar({ name, src, agent, size = 'normal', label }: AvatarProps) {
  return (
    <Base.Root
      className="part-box part-avatar"
      data-size={size}
      data-hue={agent ? undefined : hueOf(name)}
      data-agent={agent ? '' : undefined}
      {...(label ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true })}
    >
      {src && <Base.Image src={src} alt="" />}
      <Base.Fallback>{agent ? <Icon name="agent" /> : initialsOf(name)}</Base.Fallback>
    </Base.Root>
  );
}
