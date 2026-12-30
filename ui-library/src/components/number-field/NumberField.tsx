'use client';
import { NumberField as Base } from '@base-ui/react/number-field';
import { useEffect, useRef } from 'react';
import { Icon } from '../../base/Controls';
import { Field, useSuggested, type FieldProps } from '../../base/Field';
import './NumberField.css';

export type NumberFieldProps = FieldProps & {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** How the number reads, such as `{ style: 'currency', currency: 'USD' }`. */
  format?: Intl.NumberFormatOptions;
  /** The value is a suggestion: focus chooses all of it, so the first key replaces it. */
  suggested?: boolean;
  /** `false` leaves out the step buttons, such as in a dense row. The arrow keys still step. */
  buttons?: boolean;
};

/**
 * Reads an amount from elsewhere, such as "$12,500.00" or "12.500,00". One mark before three
 * digits is read as the region writes it.
 */
function readAmount(text: string) {
  const found = text.match(/[.,]?\d(?:[\d.,'\s]*\d)?/);
  if (!found || /\d/.test(text.replace(found[0], ''))) return null;
  const body = found[0].replace(/['\s]/g, '');
  const marks = body.match(/[.,]/g) ?? [];
  const last = marks.at(-1);
  const at = last ? body.lastIndexOf(last) : -1;
  const region = new Intl.NumberFormat().formatToParts(1.5).find((part) => part.type === 'decimal');
  const isDecimal =
    last !== undefined &&
    (new Set(marks).size === 2 ||
      (marks.length === 1 &&
        (body.length - at !== 4 || /^0?$/.test(body.slice(0, at)) || last === region?.value)));
  const whole = (isDecimal ? body.slice(0, at) : body).replace(/[.,]/g, '');
  const amount = Number(isDecimal ? `${whole}.${body.slice(at + 1)}` : whole);
  return /[-−]|^\s*\(.*\)\s*$/.test(text.slice(0, text.indexOf(found[0])) || '') ? -amount : amount;
}

const typedIn = ({ target }: Event) =>
  target instanceof HTMLInputElement ? Number(target.value.replace(/[^\d.-]/g, '')) : undefined;

/** While the person types, a number outside the limits is held back. It is corrected on leaving. */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step,
  format,
  suggested,
  buttons = true,
  ...field
}: NumberFieldProps) {
  const chooses = useSuggested(suggested);
  const box = useRef<HTMLDivElement>(null);
  // `step` is how far a button goes, never a rule. As a rule the browser would block the send of
  // any other amount, and say nothing that can be seen.
  useEffect(() => {
    const unseen = box.current?.querySelector<HTMLInputElement>('input[type="number"]');
    if (unseen) unseen.step = 'any';
  });
  return (
    <Field {...field}>
      <Base.Root
        ref={box}
        {...{ value, min, max, step, format }}
        onValueChange={(next, { reason, event, cancel }) => {
          const isLimit = next !== null && (next === min || next === max);
          if (reason === 'input-change' && isLimit && typedIn(event) !== next) return cancel();
          onChange(next);
        }}
        className="part-number"
      >
        <Base.Group className="part-input">
          <Base.Input
            {...chooses}
            onPaste={(event) => {
              const input = event.currentTarget;
              const isWhole =
                (input.selectionEnd ?? 0) - (input.selectionStart ?? 0) === input.value.length;
              if (!isWhole || input.readOnly) return;
              const read = readAmount(event.clipboardData.getData('text/plain'));
              if (read === null) return;
              event.preventDefault();
              const amount = format?.style === 'percent' ? read / 100 : read;
              // Put in as if typed, so the field shows it and Undo brings the old text back.
              document.execCommand(
                'insertText',
                false,
                new Intl.NumberFormat(undefined, format).format(amount),
              );
            }}
          />
          {buttons && (
            <>
              <Base.Decrement aria-label="Less">
                <Icon name="minus" />
              </Base.Decrement>
              <Base.Increment aria-label="More">
                <Icon name="add" />
              </Base.Increment>
            </>
          )}
        </Base.Group>
      </Base.Root>
    </Field>
  );
}
