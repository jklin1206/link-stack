'use client';
import { useLayoutEffect, useRef } from 'react';
import { addDays, addMonths, dateOf, sayDay, slideIn, useToday, type Day } from '../../base/dates';
import { Button, type Tone } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { format } from '../format/format';
import { Popover } from '../popover/Popover';
import './MonthView.css';

export type MonthEvent = { id: string; day: Day; title: string; tone?: Tone };

export type MonthViewProps = {
  /** Any day of the month on screen. */
  month: Day;
  onMonth: (day: Day) => void;
  events: MonthEvent[];
  onOpen: (id: string) => void;
  today?: Day;
};

const fits = 3;

function Event({ event, onOpen }: { event: MonthEvent; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      className="part-event"
      data-tone={event.tone ?? 'plain'}
      title={event.title}
      onClick={() => onOpen(event.id)}
    >
      {event.title}
    </button>
  );
}

export function MonthView({ month, onMonth, events, onOpen, today: given }: MonthViewProps) {
  const now = useToday();
  const today = given ?? now;
  const first = `${month.slice(0, 7)}-01`;
  const start = addDays(first, -dateOf(first).getDay());
  // Always six weeks, so the height stays when the month turns.
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day)),
  );
  const root = useRef<HTMLElement>(null);
  const was = useRef(first);
  const tallest = useRef({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const box = root.current!;
    // Narrow, the month is a list whose length changes. The box keeps the height it had.
    const { offsetWidth: width, offsetHeight: height } = box;
    const kept = tallest.current.width === width ? tallest.current.height : 0;
    tallest.current = { width, height: Math.max(kept, height) };
    box.style.minHeight = `${tallest.current.height}px`;
    if (was.current === first) return;
    slideIn(box.querySelectorAll('tbody'), first > was.current ? 1 : -1);
    was.current = first;
  });
  return (
    <section ref={root} className="part-panel part-month" aria-label="Month">
      <div className="part-top">
        <h2 aria-live="polite">{sayDay(first, { month: 'long', day: undefined }, today)}</h2>
        <Button quiet onClick={() => onMonth(today)}>
          Today
        </Button>
        <IconButton
          icon="left"
          label="Month before"
          onClick={() => onMonth(addMonths(first, -1))}
        />
        <IconButton icon="right" label="Next month" onClick={() => onMonth(addMonths(first, 1))} />
      </div>
      <table>
        <thead>
          <tr>
            {weeks[0]!.map((day) => (
              <th key={day} scope="col">
                {dateOf(day).toLocaleDateString('en-US', { weekday: 'short' })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const own = events.filter((event) => event.day === day);
                const shown = own.length > fits ? own.slice(0, fits - 1) : own;
                return (
                  <td
                    key={day}
                    data-other={day.startsWith(first.slice(0, 7)) ? undefined : ''}
                    data-free={own.length ? undefined : ''}
                    aria-current={day === today ? 'date' : undefined}
                  >
                    <time dateTime={day}>
                      <span aria-hidden="true">{dateOf(day).getDate()}</span>
                      <span className="part-long" aria-hidden="true">
                        {sayDay(day, { weekday: 'long' }, today)}
                      </span>
                      <span className="part-hidden">
                        {sayDay(day, { weekday: 'long', month: 'long' }, today)},{' '}
                        {format.plural(own.length, {
                          one: '# entry',
                          other: '# entries',
                          none: 'nothing',
                        })}
                      </span>
                    </time>
                    {shown.map((event) => (
                      <Event key={event.id} event={event} onOpen={onOpen} />
                    ))}
                    {own.length > fits && (
                      <Popover
                        title={sayDay(day, { weekday: 'long' }, today)}
                        trigger={
                          <button type="button" className="part-rest">
                            {own.length - shown.length} more
                          </button>
                        }
                      >
                        <div className="part-box part-month-day">
                          {own.map((event) => (
                            <Event key={event.id} event={event} onOpen={onOpen} />
                          ))}
                        </div>
                      </Popover>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!events.some((event) => event.day.startsWith(first.slice(0, 7))) && (
        <p className="part-note">Nothing this month.</p>
      )}
    </section>
  );
}
