'use client';
import { Popover } from '@base-ui/react/popover';
import { useRef, useState } from 'react';
import { Calendar } from '../calendar/Calendar';
import { Icon } from '../../base/Controls';
import { sayDay, useToday, type Day } from '../../base/dates';
import { Field, type FieldProps } from '../../base/Field';
import { usePortal } from '../../base/portal';
import { readDay } from '../../base/readDay';
import './DateField.css';

export type DateFieldProps = Omit<FieldProps, 'name'> & {
  /** A day such as "2027-01-14". Leave it out while none is chosen. */
  value?: Day | undefined;
  onChange: (value: Day) => void;
  placeholder?: string;
  min?: Day;
  max?: Day;
  /** Quick choices, such as "Tomorrow". */
  shortcuts?: { label: string; value: Day }[];
  /** It defaults to the clock. */
  today?: Day;
};

export function DateField({
  value,
  onChange,
  placeholder = 'Choose a date',
  min,
  max,
  shortcuts,
  today: given,
  ...field
}: DateFieldProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const typing = useRef<HTMLInputElement>(null);
  const pick = (day: Day) => {
    onChange(day);
    setOpen(false);
  };
  const now = useToday();
  const today = given ?? now;
  const judge = (text: string) => {
    const read = readDay(text, today, max);
    const isOff = Boolean(read && ((min && read < min) || (max && read > max)));
    const about = !text.trim()
      ? undefined
      : !read
        ? 'Try “tomorrow”, “next fri” or “dec 24”.'
        : `${sayDay(read, { weekday: 'long' }, today)}${isOff ? ' cannot be chosen.' : ''}`;
    return { read, isOff, about, isWrong: about !== undefined && (!read || isOff) };
  };
  const { read, isOff, about, isWrong } = judge(typed);
  // What is wrong is said when the typing stops. What was understood shows at once.
  const [told, setTold] = useState<string>();
  const wait = useRef<number>(undefined);
  const type = (text: string) => {
    setTyped(text);
    clearTimeout(wait.current);
    const next = judge(text);
    if (next.isWrong) wait.current = window.setTimeout(() => setTold(next.about), 600);
    else setTold(undefined);
  };
  const says = isWrong ? told : about;
  const shown = value && sayDay(value, { weekday: 'short' }, today);
  return (
    <Field {...field} isGroup>
      <Popover.Root
        open={isOpen}
        onOpenChange={(next) => {
          setOpen(next);
          type('');
        }}
      >
        <Popover.Trigger
          className="part-input"
          disabled={field.disabled}
          aria-label={`${field.label}: ${shown ?? placeholder}`}
        >
          <Icon name="calendar" />
          <span data-empty={shown ? undefined : ''}>{shown ?? placeholder}</span>
        </Popover.Trigger>
        <Popover.Portal container={portal}>
          <Popover.Positioner className="part-positioner" align="start" sideOffset={6}>
            <Popover.Popup
              className="part-box part-popup part-date-popup"
              onKeyDown={({ key, target, ctrlKey, metaKey, altKey }) => {
                // A letter typed over the calendar goes to the field above it.
                const isText = /^[a-z0-9]$/i.test(key) && !ctrlKey && !metaKey && !altKey;
                if (isText && target !== typing.current) typing.current?.focus();
              }}
              initialFocus={() =>
                document.querySelector<HTMLElement>('.part-date-popup [tabindex="0"][data-day]')
              }
            >
              <div className="part-typed">
                <input
                  ref={typing}
                  aria-label={`${field.label}, typed`}
                  placeholder="Type a date, such as next fri"
                  autoComplete="off"
                  value={typed}
                  onChange={(event) => type(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    if (read && !isOff) pick(read);
                    else setTold(about);
                  }}
                />
                <p className={says ? 'part-hint' : 'part-hidden'} role="status">
                  {says}
                </p>
              </div>
              {shortcuts && (
                <div className="part-shortcuts">
                  {shortcuts.map((shortcut) => (
                    <button key={shortcut.label} type="button" onClick={() => pick(shortcut.value)}>
                      {shortcut.label}
                    </button>
                  ))}
                </div>
              )}
              <Calendar
                from={(!isOff && read) || value}
                shows={read}
                onPick={pick}
                today={today}
                {...(min && { min })}
                {...(max && { max })}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </Field>
  );
}
