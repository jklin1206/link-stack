'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { settle } from '../../base/motion';
import '../../base/base.css';
import './SettleIn.css';

export type SettleInProps = {
  /** The rows, or one block. Render it once the content is there. */
  children: ReactNode;
  /** The rows are `li`, and this names the list. */
  list?: string;
};

export function SettleIn({ children, list }: SettleInProps) {
  const box = useRef<HTMLDivElement & HTMLUListElement>(null);
  useLayoutEffect(() => {
    const moves = settle([...box.current!.children]);
    return () => {
      for (const each of moves) each.cancel();
    };
  }, []);
  const look = { ref: box, className: 'part-box part-settle-in' };
  return list === undefined ? (
    <div {...look}>{children}</div>
  ) : (
    <ul {...look} aria-label={list}>
      {children}
    </ul>
  );
}
