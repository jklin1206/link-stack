'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { addDays, addMonths, dateOf, sayDay, slideIn, useToday, type Day } from '../../base/dates';
import { IconButton } from '../icon-button/IconButton';
import './Calendar.css';

export type CalendarProps = {
  /** The first chosen day, such as "2027-01-14". */
  from?: Day | undefined;
  /** The last chosen day of a range. */
  to?: Day | undefined;
  onPick: (day: Day) => void;
  min?: Day;
  max?: Day;
  /** Days with something on them get a dot. */
  marked?: Day[];
  /** Days that cannot be chosen, such as a full or closed day. */
  off?: (day: Day) => boolean;
  /** What a day holds, for screen readers, such as "3 free" or "closed". */
  holds?: (day: Day) => string | undefined;
  today?: Day;
  /** Turns to the month of this day when it changes. */
  shows?: Day | undefined;
  /** While only the first day is chosen, the days up to the pointer or the focus show as chosen. It gets the last one. */
  onPreview?: (day: Day) => void;
};

export function Calendar({
  from,
  to: chosenTo,
  onPick,
  min,
  max,
  marked = [],
  off,
  holds,
  today: given,
  shows,
  onPreview,
}: CalendarProps) {
  const now = useToday();
  const today = given ?? now;
  const [active, setActive] = useState(from ?? today);
  const [asked, setAsked] = useState(shows);
  if (asked !== shows) {
    setAsked(shows);
    if (shows) setActive(shows);
  }
  const [over, setOver] = useState<Day>();
  const previews = onPreview !== undefined && from !== undefined && chosenTo === undefined;
  const preview = previews ? (over ?? active) : undefined;
  const [low, high] =
    preview && from && preview < from ? [preview, from] : [from, chosenTo ?? preview];
  const grid = useRef<HTMLTableElement>(null);
  const month = active.slice(0, 7);
  const first = `${month}-01`;
  const start = addDays(first, -dateOf(first).getDay());
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day)),
  );
  const isOff = (day: Day) =>
    (min !== undefined && day < min) || (max !== undefined && day > max) || (off?.(day) ?? false);

  const isMoving = useRef(false);
  useLayoutEffect(() => {
    if (!isMoving.current) return;
    isMoving.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${active}"]`)?.focus();
  }, [active]);
  const reach = (day: Day) => {
    if (!previews || day === preview) return;
    setOver(day);
    onPreview(day);
  };
  const shownMonth = useRef(month);
  // A key press changes the month at once.
  const byKey = useRef(false);
  useLayoutEffect(() => {
    const was = shownMonth.current;
    shownMonth.current = month;
    const body = grid.current?.tBodies[0];
    if (was !== month && !byKey.current && body) slideIn([body], month > was ? 1 : -1);
  }, [month]);
  const keys: Record<string, (day: Day) => Day> = {
    ArrowLeft: (day) => addDays(day, -1),
    ArrowRight: (day) => addDays(day, 1),
    ArrowUp: (day) => addDays(day, -7),
    ArrowDown: (day) => addDays(day, 7),
    PageUp: (day) => addMonths(day, -1),
    PageDown: (day) => addMonths(day, 1),
    Home: (day) => addDays(day, -dateOf(day).getDay()),
    End: (day) => addDays(day, 6 - dateOf(day).getDay()),
  };

  return (
    <div className="part-box part-calendar">
      <div className="part-head">
        <strong aria-live="polite">
          {sayDay(first, { month: 'long', day: undefined }, today)}
        </strong>
        <IconButton
          icon="left"
          label="Month before"
          onClick={() => {
            byKey.current = false;
            setActive(addMonths(active, -1));
          }}
        />
        <IconButton
          icon="right"
          label="Next month"
          onClick={() => {
            byKey.current = false;
            setActive(addMonths(active, 1));
          }}
        />
      </div>
      <table
        ref={grid}
        role="grid"
        aria-label={sayDay(first, { month: 'long', day: undefined })}
        onKeyDown={(event) => {
          const next = keys[event.key];
          if (!next) return;
          event.preventDefault();
          isMoving.current = true;
          byKey.current = true;
          setActive(next(active));
          reach(next(active));
        }}
        onPointerOver={({ target }) => {
          const day = target instanceof HTMLElement ? target.dataset.day : undefined;
          if (day) reach(day);
        }}
      >
        <thead>
          <tr>
            {weeks[0]!.map((day) => (
              <th key={day} scope="col" abbr={sayDay(day, { weekday: 'long' })}>
                {sayDay(day, {
                  weekday: 'narrow',
                  month: undefined,
                  day: undefined,
                  year: undefined,
                })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const isChosen = day === from || day === chosenTo;
                const isBetween = low && high && day > low && day < high;
                const isWide = low && high && low < high;
                return (
                  <td
                    key={day}
                    aria-selected={isChosen || Boolean(isBetween && !preview)}
                    data-between={isBetween ? '' : undefined}
                    data-start={isWide && day === low ? '' : undefined}
                    data-end={isWide && day === high ? '' : undefined}
                    data-preview={preview ? '' : undefined}
                  >
                    <button
                      type="button"
                      data-day={day}
                      tabIndex={day === active ? 0 : -1}
                      aria-disabled={isOff(day) || undefined}
                      aria-label={[
                        sayDay(day, { weekday: 'long', month: 'long' }, today),
                        holds?.(day) ??
                          (isOff(day)
                            ? 'not available'
                            : marked.includes(day)
                              ? 'marked'
                              : undefined),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      aria-current={day === today ? 'date' : undefined}
                      data-chosen={isChosen ? '' : undefined}
                      data-other={day.startsWith(month) ? undefined : ''}
                      data-marked={marked.includes(day) ? '' : undefined}
                      onClick={() => {
                        if (isOff(day)) return;
                        byKey.current = false;
                        setActive(day);
                        onPick(day);
                      }}
                    >
                      {dateOf(day).getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
