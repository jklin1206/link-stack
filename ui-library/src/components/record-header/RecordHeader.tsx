'use client';
import type { ReactNode } from 'react';
import { Icon, Tag, type Tone } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import './RecordHeader.css';

export type RecordHeaderProps = {
  title: ReactNode;
  status?: { text: string; tone: Tone } | undefined;
  /** Two to four facts that matter most, such as the supplier and the total. */
  facts?: string[];
  onBack?: () => void;
  backLabel?: string;
  /** One main button. On a phone it takes the width, under the title. */
  children?: ReactNode;
  /** The rest of the actions. */
  more?: MenuEntry[];
  /** A picture or initials of the record, such as an `Avatar`. */
  mark?: ReactNode;
  /** The money that is at stake. It shows large. */
  amount?: string;
  /** Where it stands, as something that can be changed, such as a `StatusMenu`. */
  stage?: ReactNode;
  /** Who has it, such as an `AssignMenu`. */
  owner?: ReactNode;
};

export function RecordHeader({
  title,
  status,
  facts = [],
  onBack,
  backLabel = 'Back',
  children,
  more,
  mark,
  amount,
  stage,
  owner,
}: RecordHeaderProps) {
  const hasRow = amount !== undefined || stage !== undefined || owner !== undefined;
  return (
    <header className="part-box part-record-header">
      <div className="part-record-top">
        {onBack && <IconButton icon="left" label={backLabel} onClick={onBack} />}
        {mark}
        <div className="part-record-title">
          <h1>{title}</h1>
          {status && <Tag tone={status.tone}>{status.text}</Tag>}
          {facts.length > 0 && <p>{facts.join(' · ')}</p>}
        </div>
        {(children || more) && (
          <div className="part-record-does">
            {children}
            {more && (
              <Menu
                align="end"
                trigger={
                  <button type="button" className="part-record-more" aria-label="More">
                    <Icon name="more" />
                    <span>More</span>
                  </button>
                }
                items={more}
              />
            )}
          </div>
        )}
      </div>
      {hasRow && (
        <div className="part-record-row">
          {amount !== undefined && <strong className="part-record-amount">{amount}</strong>}
          {stage}
          {owner}
        </div>
      )}
    </header>
  );
}
