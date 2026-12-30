'use client';
import { useEffect, useRef } from 'react';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import '../../base/base.css';
import './FormProblems.css';

export type FormProblemsProps = {
  /** `name` is the `name` of the field, and a press on the line goes there. Show the same text at the field. */
  problems: { name: string; text: string }[];
  /** Raise it by one each time the person tries to send, so the focus comes here again. */
  tries: number;
};

/** Puts the focus on the field with this `name`. */
export function focusField(form: HTMLFormElement | null | undefined, name: string) {
  const field = form?.elements.namedItem(name);
  const input = field instanceof RadioNodeList ? field[0] : field;
  if (!(input instanceof HTMLElement)) return;
  input.focus();
  input.closest('.part-field')?.scrollIntoView({ block: 'nearest' });
}

/** Put it at the top, inside the same `<form>` as the fields. */
export function FormProblems({ problems, tries }: FormProblemsProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tries > 0) root.current?.focus();
  }, [tries]);
  if (problems.length === 0) return null;
  return (
    <div
      ref={root}
      className="part-box part-form-problems"
      role="group"
      aria-label="Problems"
      tabIndex={-1}
    >
      <Icon name="warning" />
      <div>
        <strong>
          {problems.length === 1 ? '1 field needs' : `${problems.length} fields need`} a change
        </strong>
        <ul>
          {problems.map(({ name, text }) => (
            <li key={`${name} ${text}`}>
              <button type="button" onClick={() => focusField(root.current?.closest('form'), name)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
