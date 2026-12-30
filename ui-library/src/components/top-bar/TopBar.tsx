'use client';
import type { ReactNode } from 'react';
import '../../base/base.css';
import './TopBar.css';

export type TopBarProps = {
  /** The page. One or two words. */
  title: ReactNode;
  /** One quiet line under the title: a count, a date or what the page is for. */
  lead?: ReactNode;
  /** Goes left of the title, such as a way back. */
  start?: ReactNode;
  /** One main button at most, on the far right. */
  children?: ReactNode;
};

export function TopBar({ title, lead, start, children }: TopBarProps) {
  return (
    <header className="part-box part-top-bar">
      <div className="part-page">
        {start}
        <div className="part-name">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
      </div>
      {children && <div className="part-does">{children}</div>}
    </header>
  );
}
