'use client';
import type { ReactNode } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import './EmptyState.css';

export type EmptyStateProps = {
  /** `done` and `no-match` have their own mark. */
  icon?: IconName;
  /** `done`: all is handled. `no-match`: a search or a filter leaves nothing. */
  kind?: 'done' | 'no-match';
  /** A small drawing from the app's trade, up to 96 px tall. It takes the place of the icon. */
  picture?: ReactNode;
  /** What is not there, or that all is done. */
  title: string;
  /** What fills it, in one sentence. It does not repeat the title. */
  line?: string;
  /** One main button, and at most a quiet one beside it. */
  children?: ReactNode;
  /** Faint dots behind it, for a page that has nothing else. */
  dots?: boolean;
};

const marks = { done: 'check', 'no-match': 'search' } as const;

export function EmptyState({ icon, kind, picture, title, line, children, dots }: EmptyStateProps) {
  const mark = icon ?? (kind && marks[kind]);
  return (
    <div className="part-box part-empty-state" data-kind={kind} data-dots={dots ? '' : undefined}>
      {picture ? (
        <span className="part-picture" aria-hidden="true">
          {picture}
        </span>
      ) : (
        mark && (
          <span className="part-mark">
            <Icon name={mark} />
          </span>
        )
      )}
      <h2>{title}</h2>
      {line && line !== title && <p>{line}</p>}
      {children && <div>{children}</div>}
    </div>
  );
}
