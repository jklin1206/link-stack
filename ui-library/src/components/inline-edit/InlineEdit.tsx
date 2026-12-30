'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { Icon, Problem } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './InlineEdit.css';

export type InlineEditProps = {
  /** What it is, such as "Order name". */
  label: string;
  value: string;
  /** Saves on Enter and on leaving the field. Escape puts the old text back. */
  onSave: (value: string) => void | Promise<void>;
  placeholder?: string;
};

export function InlineEdit({ label, value, onSave, placeholder = 'Empty' }: InlineEditProps) {
  const [draft, setDraft] = useState<string>();
  const button = useRef<HTMLButtonElement>(null);
  const returns = useRef(false);
  useLayoutEffect(() => {
    if (draft !== undefined || !returns.current) return;
    returns.current = false;
    button.current?.focus();
  }, [draft]);
  const { isBusy, failure, run } = useTasks({ forgets: true });

  const save = () => {
    const text = draft?.trim();
    if (text === undefined || isBusy('save')) return;
    if (!text || text === value) return setDraft(undefined);
    void run(
      'save',
      () => onSave(text),
      () => setDraft(undefined),
    );
  };

  return (
    <span className="part-box part-inline-edit">
      {draft === undefined ? (
        <button
          ref={button}
          type="button"
          aria-label={`${label}: ${value || placeholder}. Edit`}
          onClick={() => setDraft(value)}
        >
          <span data-empty={value ? undefined : ''}>{value || placeholder}</span>
          <Icon name="edit" />
        </button>
      ) : (
        <>
          {/* Holds the room of the button, so nothing moves when editing starts. */}
          <span className="part-holds" aria-hidden="true">
            <span>{value || placeholder}</span>
            <Icon name="edit" />
          </span>
          <input
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just pressed the text to edit it.
            autoFocus
            aria-label={label}
            aria-busy={isBusy('save')}
            readOnly={isBusy('save')}
            value={draft}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              returns.current = false;
              save();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                returns.current = true;
                save();
              }
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              returns.current = true;
              setDraft(undefined);
            }}
          />
        </>
      )}
      {draft !== undefined && failure('save') && <Problem>{failure('save')}</Problem>}
    </span>
  );
}
