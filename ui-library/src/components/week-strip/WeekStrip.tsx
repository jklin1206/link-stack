'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { Calendar } from '../calendar/Calendar';
import { dateOf, sayDay, slideIn, useToday, type Day } from '../../base/dates';
import { IconButton } from '../icon-button/IconButton';
import './WeekStrip.css';

export type DayRoom = {
  day: Day;
  /** Without it, the day has room. */
  room?: 'open' | 'few' | 'full' | 'closed';
  /** How many times are free. It shows when the room is `few`. */
  left?: number;
};

export type WeekStripProps = {
  /** What is chosen, for screen readers. */
  label?: string;
  /** The days that can be chosen or waited for, in order. */
  days: DayRoom[];
  value?: Day | undefined;
  onChange: (day: Day) => void;
  /** Adds a button that opens the whole month. */
  month?: boolean;
  /** Full days can be chosen too, such as to join a waitlist. */
  fullOpens?: boolean;
  /** It defaults to the clock. */
  today?: Day;
};

const words = (room: DayRoom) => {
  if (room.room === 'closed') return 'Closed';
  if (room.room === 'full') return 'Full';
  return room.room === 'few' ? `${room.left ?? 'Few'} left` : '';
};
/** What a day holds, for screen readers: "closed", "2 left" or "5 free". */
const holds = (room: DayRoom) =>
  words(room).toLowerCase() || (room.left === undefined ? 'free' : `${room.left} free`);

export function WeekStrip({
  label = 'Day',
  days,
  value,
  onChange,
  month = true,
  fullOpens,
  today: given,
}: WeekStripProps) {
  const now = useToday();
  const today = given ?? now;
  const [isMonth, setMonth] = useState(false);
  const [ends, setEnds] = useState({ start: true, end: true });
  const strip = useRef<HTMLDivElement>(null);
  const isOff = (each: DayRoom) => each.room === 'closed' || (each.room === 'full' && !fullOpens);
  const active = days.find((each) => each.day === value) ?? days.find((each) => !isOff(each));

  /** The day whose month the title names: the chosen one while it shows, else the first one. */
  const [titled, setTitled] = useState<Day>();
  const measure = () => {
    const box = strip.current;
    if (!box) return;
    const next = {
      start: box.scrollLeft < 2,
      end: box.scrollLeft + box.clientWidth > box.scrollWidth - 2,
    };
    setEnds((was) => (was.start === next.start && was.end === next.end ? was : next));
    const view = box.getBoundingClientRect();
    const seen = [...box.querySelectorAll<HTMLElement>('[data-day]')].filter((each) => {
      const { left, right } = each.getBoundingClientRect();
      return left >= view.left - 1 && right <= view.right + 1;
    });
    const chosen = seen.find((each) => each.getAttribute('aria-checked') === 'true');
    setTitled((chosen ?? seen[0])?.dataset.day);
  };
  const followed = useRef('');
  useLayoutEffect(() => {
    const key = `${value}|${days.length}|${isMonth}`;
    if (followed.current === key) return;
    followed.current = key;
    const box = strip.current;
    const chosen = box?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (box && chosen) {
      const [left, right] = [chosen.offsetLeft, chosen.offsetLeft + chosen.offsetWidth];
      if (left < box.scrollLeft || right > box.scrollLeft + box.clientWidth) {
        box.scrollLeft = left - 4;
      }
    }
    measure();
  });
  const page = (by: number) => {
    const box = strip.current;
    if (!box) return;
    box.scrollLeft += by * box.clientWidth * 0.85;
    slideIn(box.children, by);
  };

  const step = (from: Day, by: number) => {
    let at = days.findIndex((each) => each.day === from);
    do at += by;
    while (days[at] && isOff(days[at]!));
    const next = days[at];
    if (!next) return;
    onChange(next.day);
    // At once, so the next arrow starts from this day.
    strip.current?.querySelector<HTMLElement>(`[data-day="${next.day}"]`)?.focus();
  };

  const onArrow = (event: React.KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    step((event.currentTarget as HTMLElement).dataset.day!, by);
  };

  return (
    <div className="part-box part-week-strip">
      <div className="part-head">
        <strong>
          {isMonth || !active
            ? label
            : sayDay(titled ?? active.day, { month: 'long', day: undefined }, today)}
        </strong>
        {!isMonth && (
          <>
            <IconButton
              icon="left"
              label="Earlier days"
              stays
              disabled={ends.start}
              onClick={() => page(-1)}
            />
            <IconButton
              icon="right"
              label="Later days"
              stays
              disabled={ends.end}
              onClick={() => page(1)}
            />
          </>
        )}
        {month && (
          <IconButton
            icon="calendar"
            label={isMonth ? 'Show days' : 'Show month'}
            aria-expanded={isMonth}
            onClick={() => setMonth(!isMonth)}
          />
        )}
      </div>
      {isMonth ? (
        <Calendar
          from={value}
          today={today}
          holds={(day) => {
            const found = days.find((each) => each.day === day);
            return found && holds(found);
          }}
          onPick={(day) => {
            onChange(day);
            setMonth(false);
          }}
          {...(days[0] && { min: days[0].day, max: days.at(-1)!.day, shows: value })}
          off={(day) => {
            const found = days.find((each) => each.day === day);
            return !found || isOff(found);
          }}
        />
      ) : (
        <div
          ref={strip}
          className="part-days part-scroll"
          role="radiogroup"
          aria-label={label}
          onScroll={measure}
        >
          {days.map((each) => (
            <button
              key={each.day}
              type="button"
              role="radio"
              data-day={each.day}
              data-room={each.room ?? 'open'}
              aria-checked={each.day === value}
              aria-disabled={isOff(each) || undefined}
              aria-label={`${sayDay(each.day, { weekday: 'long', month: 'long' }, today)}, ${holds(each)}`}
              aria-current={each.day === today ? 'date' : undefined}
              tabIndex={each.day === active?.day ? 0 : -1}
              onClick={() => !isOff(each) && onChange(each.day)}
              onKeyDown={onArrow}
            >
              <span>
                {sayDay(each.day, {
                  weekday: 'short',
                  month: undefined,
                  day: undefined,
                  year: undefined,
                })}
              </span>
              <strong>{dateOf(each.day).getDate()}</strong>
              <small>{words(each)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
