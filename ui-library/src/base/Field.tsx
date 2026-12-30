'use client';
import { Field as Base } from '@base-ui/react/field';
import { useRef, type FocusEvent, type MouseEvent, type ReactNode } from 'react';
import './keyboard';
import './base.css';

export type FieldProps = {
  label: string;
  /** Hides the label from sight. Screen readers still say it. */
  hideLabel?: boolean | undefined;
  /** One short sentence under the field. */
  hint?: string | undefined;
  /** What is wrong and how to fix it. It takes the place of the hint. */
  problem?: string | undefined;
  /** Says so beside the label. Mark the few: most fields of a form are needed. */
  optional?: boolean | undefined;
  disabled?: boolean | undefined;
  name?: string | undefined;
};

/** What a suggested value needs on its input: focus chooses it, until the person has typed. */
export function useSuggested(suggested: boolean | undefined) {
  const typed = useRef(false);
  const arrives = useRef(false);
  const choose = ({ currentTarget }: { currentTarget: HTMLInputElement }) => {
    if (suggested && !typed.current) currentTarget.select();
  };
  return {
    onFocus: (event: FocusEvent<HTMLInputElement>) => choose(event),
    onMouseDown: ({ currentTarget }: MouseEvent<HTMLInputElement>) => {
      arrives.current = document.activeElement !== currentTarget;
    },
    // The press that brought the focus would put a caret in place of the choice.
    onMouseUp: (event: MouseEvent<HTMLInputElement>) => {
      if (!arrives.current || !suggested || typed.current) return;
      arrives.current = false;
      event.preventDefault();
      choose(event);
    },
    onInput: () => {
      typed.current = true;
    },
  };
}

/** The label, hint and problem around one input. */
export function Field({
  label,
  hideLabel,
  hint,
  problem,
  optional,
  disabled,
  name,
  isGroup,
  children,
}: FieldProps & { isGroup?: boolean; children: ReactNode }) {
  const says = (
    <>
      {label}
      {optional && <span className="part-hint"> Optional</span>}
    </>
  );
  const labelClass = hideLabel ? 'part-hidden' : 'part-label';
  return (
    <Base.Root
      className="part-box part-field"
      invalid={problem !== undefined}
      disabled={disabled}
      name={name}
    >
      {isGroup ? (
        <Base.Label className={labelClass} nativeLabel={false} render={<div />}>
          {says}
        </Base.Label>
      ) : (
        <Base.Label className={labelClass}>{says}</Base.Label>
      )}
      {children}
      {problem !== undefined ? (
        <Base.Error match role="alert" className="part-problem">
          {problem}
        </Base.Error>
      ) : (
        hint && <Base.Description className="part-hint">{hint}</Base.Description>
      )}
    </Base.Root>
  );
}
