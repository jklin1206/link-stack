import type { ReactNode } from 'react';
import { Icon } from './Controls';
import { missing } from '../components/format/format';
import './base.css';
import './Value.css';

/** The quiet sign for a value that nobody knows, with words for a screen reader. */
export function Missing() {
  return (
    <span className="part-missing">
      <span aria-hidden="true">{missing}</span>
      <span className="part-hidden">No value</span>
    </span>
  );
}

/** Lets an address or a link break at the @, the dot or the slash, not inside a word. */
export function breakable(value: ReactNode) {
  if (typeof value !== 'string' || !/[@/]/.test(value)) return value;
  return value
    .split(/(?<=[@./_])/)
    .flatMap((piece, at) => (at ? [<wbr key={at} />, piece] : piece));
}

export type FigureLinkProps = {
  /** A link to what is behind the figure. */
  href?: string | undefined;
  /** A press on the figure, to open what is behind it. */
  onOpen?: (() => void) | undefined;
};

/** A figure that opens what is behind it. The press counts anywhere on its card. */
export function FigureLink({
  href,
  onOpen,
  name,
  children,
}: FigureLinkProps & { name: string; children: ReactNode }) {
  if (!href && !onOpen) return children;
  const inside = (
    <>
      {children}
      <Icon name="right" />
    </>
  );
  return href ? (
    <a className="part-figure-link" href={href} aria-label={name} onClick={onOpen}>
      {inside}
    </a>
  ) : (
    <button type="button" className="part-figure-link" aria-label={name} onClick={onOpen}>
      {inside}
    </button>
  );
}
