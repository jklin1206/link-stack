'use client';
import { useState, type ReactElement } from 'react';
import { Button } from '../../base/Controls';
import { addDays, dayOf } from '../../base/dates';
import { PickButton, PickMenu, type PickMenuProps } from '../../base/PickMenu';
import { at, quickTimes, sayClock, sayDayOf, sayMoment, type When } from '../../base/when';
import { readDay } from '../../base/readDay';
import './SnoozeMenu.css';

export type SnoozeMenuProps = {
  onSnooze: (date: Date) => void;
  /** Until when it sleeps now. With `onWake` the menu offers to bring it back. */
  value?: When | undefined;
  onWake?: () => void;
  now?: When;
  compact?: boolean;
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the focus goes on close when the trigger is gone, such as with its row. */
  returnTo?: PickMenuProps['returnTo'];
  label?: string;
  align?: 'start' | 'center' | 'end';
};

/** A day in words and a time, with the date it means before the person takes it. */
export function TimePick({
  now,
  action,
  onPick,
}: {
  now: When;
  action: string;
  onPick: (date: Date) => void;
}) {
  const [words, setWords] = useState('');
  const [time, setTime] = useState('09:00');
  const day = readDay(words, dayOf(new Date(now)));
  const [hours = 9, minutes = 0] = time.split(':').map(Number);
  const date = day ? at(day, hours, minutes) : undefined;
  const take = () => date && onPick(date);
  return (
    <div
      className="part-box part-time-pick"
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        event.stopPropagation();
        take();
      }}
      role="group"
      aria-label="Another time"
    >
      <input
        aria-label="Day"
        placeholder="fri, jan 12…"
        value={words}
        onChange={(event) => setWords(event.target.value)}
      />
      <input
        aria-label="Time"
        type="time"
        value={time}
        onChange={(event) => setTime(event.target.value)}
      />
      <p role="status">
        {date ? sayMoment(date, now) : words ? 'Not a date yet' : 'Type a day and a time'}
      </p>
      <Button disabled={!date} onClick={take}>
        {action}
      </Button>
    </div>
  );
}

/** "13:00" today, "Sat 9:00" this week, "Thu, Jan 28" later. */
const hintOf = (date: Date, from: Date) => {
  if (dayOf(date) === dayOf(from)) return sayClock(date);
  if (dayOf(date) < addDays(dayOf(from), 7)) {
    return `${date.toLocaleDateString('en-US', { weekday: 'short' })} ${sayClock(date)}`;
  }
  return sayDayOf(date, from);
};

export function SnoozeMenu({
  onSnooze,
  value,
  onWake,
  now,
  compact,
  trigger,
  open,
  onOpenChange,
  returnTo,
  label = 'Snooze until',
  align,
}: SnoozeMenuProps) {
  const [started] = useState(() => new Date());
  const from = now ? new Date(now) : started;
  const quick = quickTimes(from);
  return (
    <PickMenu
      label={label}
      search={false}
      chosen={[]}
      options={[
        ...quick.map((each) => ({
          id: each.id,
          label: each.label,
          hint: hintOf(each.date, from),
        })),
        ...(value && onWake ? [{ id: 'wake', label: 'Bring back now' }] : []),
      ]}
      onPick={(id) => {
        const found = quick.find((each) => each.id === id);
        if (found) onSnooze(found.date);
        else onWake?.();
      }}
      foot={(close) => (
        <TimePick
          now={from}
          action="Snooze"
          onPick={(date) => {
            close();
            onSnooze(date);
          }}
        />
      )}
      {...(open !== undefined && { open })}
      {...(onOpenChange && { onOpenChange })}
      returnTo={returnTo}
      {...(align && { align })}
      trigger={
        trigger ?? (
          <PickButton label={label} icon="clock" compact={compact}>
            {value ? sayMoment(value, from) : 'Snooze'}
          </PickButton>
        )
      }
    />
  );
}
