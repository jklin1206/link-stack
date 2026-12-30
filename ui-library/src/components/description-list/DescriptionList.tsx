'use client';
import type { ReactNode } from 'react';
import { CopyButton } from '../copy-button/CopyButton';
import { breakable, Missing } from '../../base/Value';
import '../../base/base.css';
import './DescriptionList.css';

export type DescriptionListProps = {
  /** Missing values show a quiet dash. */
  items: {
    name: string;
    value?: ReactNode;
    /** Makes the value a link. */
    href?: string;
    /** A button beside the value that copies it. `true` copies a value that is text. */
    copy?: boolean | string;
  }[];
  /** Two columns of facts where there is room. */
  columns?: boolean;
};

export function DescriptionList({ items, columns }: DescriptionListProps) {
  return (
    <div className="part-box part-description" data-columns={columns ? '' : undefined}>
      <dl>
        {items.map(({ name, value, href, copy }) => {
          const isMissing = value === undefined || value === null || value === '';
          const text = typeof copy === 'string' ? copy : copy && !isMissing ? String(value) : '';
          return (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {isMissing ? (
                  <Missing />
                ) : href ? (
                  <a href={href}>{breakable(value)}</a>
                ) : (
                  <span>{breakable(value)}</span>
                )}
                {text && <CopyButton text={text} />}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
