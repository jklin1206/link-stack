'use client';
import { Popover } from '@base-ui/react/popover';
import { useState } from 'react';
import { Calendar } from '../calendar/Calendar';
import { Icon } from '../../base/Controls';
import { daysIn, sayDay, sayDays, useToday, type Day } from '../../base/dates';
import { Field, type FieldProps } from '../../base/Field';
import { format } from '../format/format';
import { usePortal } from '../../base/portal';
import '../date-field/DateField.css';

export type DateRangeProps = Omit<FieldProps, 'name'> & {
  value?: { from: Day; to: Day } | undefined;
  onChange: (value: { from: Day; to: Day }) => void;
  placeholder?: string;
  /** Quick choices, such as "Last 30 days". */
  shortcuts?: { label: string; from: Day; to: Day }[];
  /** It defaults to the clock. */
  today?: Day;
};

const length = (from: Day, to: Day) =>
  format.plural(daysIn(from, to), { one: '# day', other: '# days' });

export function DateRange({
  value,
  onChange,
  placeholder = 'Choose dates',
  shortcuts,
  today: given,
  ...field
}: DateRangeProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const [start, setStart] = useState<Day>();
  const [over, setOver] = useState<Day>();
  const now = useToday();
  const today = given ?? now;
  const choose = (from: Day, to: Day) => {
    onChange(from <= to ? { from, to } : { from: to, to: from });
    setStart(undefined);
    setOver(undefined);
    setOpen(false);
  };
  const shown = value && sayDays(value.from, value.to, today);
  const about = () => {
    if (!start)
      return shown ? `${shown} · ${length(value.from, value.to)}` : 'Choose the first day.';
    if (!over || over === start) return `${sayDay(start, {}, today)}. Now choose the last day.`;
    const [from, to] = over < start ? [over, start] : [start, over];
    return `${sayDays(from, to, today)} · ${length(from, to)}`;
  };
  return (
    <Field {...field} isGroup>
      <Popover.Root
        open={isOpen}
        onOpenChange={(next) => {
          setOpen(next);
          setStart(undefined);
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
              initialFocus={() =>
                document.querySelector<HTMLElement>('.part-date-popup [tabindex="0"][data-day]')
              }
            >
              {shortcuts && (
                <div className="part-shortcuts">
                  {shortcuts.map(({ label, from, to }) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={!start && from === value?.from && to === value.to}
                      onClick={() => choose(from, to)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <Calendar
                from={start ?? value?.from}
                to={start ? undefined : value?.to}
                onPick={(day) => (start ? choose(start, day) : setStart(day))}
                onPreview={setOver}
                today={today}
              />
              <p className="part-hint" role="status">
                {about()}
              </p>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </Field>
  );
}
