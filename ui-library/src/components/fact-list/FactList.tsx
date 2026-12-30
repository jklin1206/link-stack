'use client';
import { useState, type ReactNode } from 'react';
import { Icon, Problem } from '../../base/Controls';
import { CopyButton } from '../copy-button/CopyButton';
import { sayDay } from '../../base/dates';
import { missing } from '../format/format';
import { InlineEdit } from '../inline-edit/InlineEdit';
import { Menu } from '../menu/Menu';
import { useTasks } from '../../base/useTasks';
import { breakable, Missing } from '../../base/Value';
import './FactList.css';

export type Fact = {
  id: string;
  label: string;
  /** Empty shows as a quiet dash. For `date` it is a day such as "2027-01-14". */
  value: string;
  kind?: 'text' | 'choice' | 'date';
  /** For `choice`. */
  options?: string[];
  /** What shows in place of the value, such as a tag or a link. */
  show?: ReactNode;
  /** Makes a value that cannot be changed a link. */
  href?: string;
  /** A button beside the value that copies it. A string copies that text instead. */
  copy?: boolean | string;
  /** With it, the fact can be changed where it stands. */
  onSave?: (value: string) => void | Promise<void>;
};

export type FactListProps = {
  facts: Fact[];
  /** `stacked` puts the label over the value, for a row of facts at the top of a page. */
  look?: 'rows' | 'stacked';
  label?: string;
};

function DateFact({ fact }: { fact: Fact }) {
  const [isEditing, setEditing] = useState(false);
  const { failure, run } = useTasks({ forgets: true });
  const save = (value: string) => {
    setEditing(false);
    if (value !== fact.value) void run('save', () => fact.onSave!(value));
  };
  return (
    <>
      {isEditing ? (
        <input
          type="date"
          className="part-fact-date"
          aria-label={fact.label}
          defaultValue={fact.value}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just pressed the date to change it.
          autoFocus
          onBlur={(event) => save(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') save(event.currentTarget.value);
            if (event.key === 'Escape') {
              event.stopPropagation();
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="part-fact-button"
          aria-label={`${fact.label}: ${fact.value ? sayDay(fact.value) : 'Empty'}. Edit`}
          onClick={() => setEditing(true)}
        >
          <span>{fact.value ? sayDay(fact.value) : missing}</span>
          <Icon name="edit" />
        </button>
      )}
      {failure('save') && <Problem>{failure('save')}</Problem>}
    </>
  );
}

function ChoiceFact({ fact }: { fact: Fact }) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <>
      <Menu
        items={(fact.options ?? []).map((option) => ({
          label: option,
          checked: option === fact.value,
          onPress: () => void run('save', () => fact.onSave!(option)),
        }))}
        trigger={
          <button
            type="button"
            className="part-fact-button"
            aria-busy={isBusy('save')}
            aria-label={`${fact.label}: ${fact.value || 'Empty'}. Change`}
          >
            <span>{fact.show ?? (fact.value || missing)}</span>
            <Icon name="down" />
          </button>
        }
      />
      {failure('save') && <Problem>{failure('save')}</Problem>}
    </>
  );
}

function ReadFact({ fact }: { fact: Fact }) {
  const shown =
    fact.show ??
    breakable(fact.kind === 'date' && fact.value ? sayDay(fact.value) : fact.value || undefined);
  if (shown === undefined) return <Missing />;
  return fact.href ? <a href={fact.href}>{shown}</a> : shown;
}

/** Facts about one thing. What can change, changes where it stands. */
export function FactList({ facts, look = 'rows', label }: FactListProps) {
  return (
    <dl className="part-box part-facts" data-look={look} {...(label && { 'aria-label': label })}>
      {facts.map((fact) => (
        <div key={fact.id}>
          <dt>{fact.label}</dt>
          <dd>
            {!fact.onSave ? (
              <span className="part-fact-read">
                <ReadFact fact={fact} />
              </span>
            ) : fact.kind === 'choice' ? (
              <ChoiceFact fact={fact} />
            ) : fact.kind === 'date' ? (
              <DateFact fact={fact} />
            ) : (
              <InlineEdit
                label={fact.label}
                value={fact.value}
                onSave={fact.onSave}
                placeholder={missing}
              />
            )}
            {fact.copy && (typeof fact.copy === 'string' || fact.value) && (
              <CopyButton text={typeof fact.copy === 'string' ? fact.copy : fact.value} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
