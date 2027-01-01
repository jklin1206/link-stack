'use client';
import { Fragment, useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import './base.css';
import { icons, type IconName } from './icons';
import { isRepeatPress } from './keyboard';
import { Tooltip } from '../components/tooltip/Tooltip';

/** `you`: waits for the person. `busy`: the agent works. `ok`: done. `bad`: failed. `plain`: anything else. */
export type Tone = 'you' | 'ok' | 'busy' | 'bad' | 'plain';

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="part-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d={icons[name]} pathLength={1} />
    </svg>
  );
}

export function SwapIcon({ name }: { name: IconName }) {
  const [seen, setSeen] = useState([name]);
  if (!seen.includes(name)) setSeen([...seen, name]);
  return (
    <svg
      className="part-icon part-swap-icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      data-swaps={seen.length > 1 ? '' : undefined}
    >
      {seen.map((each) => (
        <path key={each} d={icons[each]} pathLength={1} data-on={each === name ? '' : undefined} />
      ))}
    </svg>
  );
}

export function Tag({
  tone = 'plain',
  children,
}: {
  tone?: Tone | undefined;
  children: ReactNode;
}) {
  return (
    <span className="part-tag" data-tone={tone}>
      {children}
    </span>
  );
}

export type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'className'> & {
  /** For every action that is not the main one of the view. */
  quiet?: boolean | undefined;
  /** For the last step of something that cannot be undone. */
  danger?: boolean | undefined;
  icon?: IconName | undefined;
  /** Shows a spinner and ignores clicks. The width and the focus stay. */
  busy?: boolean | undefined;
  /** Ignores the second press of a double click, a double Enter or a held key. Use it when another button can take its place. */
  once?: boolean | undefined;
  /** Why it does not work now, such as "Choose a supplier first". It turns the button off, and shows on hover, focus and press. */
  reason?: string | undefined;
  /** The longest words it will show, such as "Release 888 berths". It keeps that width. */
  room?: string | undefined;
};

export function Button(props: ButtonProps) {
  const {
    quiet,
    danger,
    icon,
    busy = false,
    once,
    reason,
    room,
    onClick,
    children,
    ...rest
  } = props;
  const reasonId = useId();
  const button = (
    <button
      type="button"
      {...rest}
      className="part-button"
      data-quiet={quiet ? '' : undefined}
      data-danger={danger ? '' : undefined}
      aria-busy={busy || undefined}
      aria-disabled={busy || reason !== undefined || undefined}
      {...(reason !== undefined && { 'aria-describedby': reasonId })}
      onClick={(event) => {
        if (busy || reason !== undefined || (once && isRepeatPress(event.detail)))
          event.preventDefault();
        else onClick?.(event);
      }}
    >
      {icon && <Icon name={icon} />}
      {room === undefined ? (
        children
      ) : (
        <span className="part-room" data-room={room}>
          <span>{children}</span>
        </span>
      )}
      {reason !== undefined && (
        <span hidden id={reasonId}>
          {reason}
        </span>
      )}
    </button>
  );
  // The button keeps its place in the tree, and so its focus, when the reason goes away.
  return 'reason' in props ? (
    <Tooltip text={reason ?? ''} off={reason === undefined} onPress>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <span className="part-problem" role="alert">
      {children}
    </span>
  );
}

export function Status({
  problem,
  children,
}: {
  problem: string | undefined;
  children: ReactNode;
}) {
  return problem ? <Problem>{problem}</Problem> : <span role="status">{children}</span>;
}

/** An address or an email that is too long breaks before the @ or a dot, not inside a word. */
export function Address({ children }: { children: string }) {
  return children.split(/(?=[@./])/).map((part, at) => (
    <Fragment key={at}>
      {at > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}
