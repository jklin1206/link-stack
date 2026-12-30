import { addDays, dayOf, type Day } from './dates';
import { keepDay } from '../components/format/format';
import { readDay } from './readDay';

/** A moment as the app has it: a `Date`, or text such as "2027-01-14T09:00". */
export type When = Date | string;

const two = (value: number) => String(value).padStart(2, '0');

export const dateAt = (when: When) =>
  when instanceof Date ? when : new Date(/^\d{4}-\d{2}-\d{2}$/.test(when) ? `${when}T00:00` : when);

/** "9:05" */
export const sayClock = (when: When) => {
  const date = dateAt(when);
  return `${date.getHours()}:${two(date.getMinutes())}`;
};

/** "Today", "Yesterday", "Tomorrow", "Mon, Jan 11" or "Jan 11, 2026". */
export function sayDayOf(when: When, now: When = new Date()) {
  const date = dateAt(when);
  const day = dayOf(date);
  const today = dayOf(dateAt(now));
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  if (day === addDays(today, 1)) return 'Tomorrow';
  const isThisYear = date.getFullYear() === dateAt(now).getFullYear();
  return keepDay(
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(isThisYear ? { weekday: 'short' } : { year: 'numeric' }),
    }),
  );
}

/** The words beside a date: "Tomorrow, Thu 9:00". */
export function sayMoment(when: When, now: When = new Date()) {
  const date = dateAt(when);
  const word = sayDayOf(date, now);
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const lead = ['Today', 'Tomorrow', 'Yesterday'].includes(word)
    ? word === 'Today'
      ? word
      : `${word}, ${weekday}`
    : word;
  return `${lead} ${sayClock(date)}`;
}

export const at = (day: Day, hours: number, minutes = 0) => {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date, hours, minutes);
};

/** "2027-01-14T09:00", with the time of this computer. */
export const momentOf = (date: Date) =>
  `${dayOf(date)}T${two(date.getHours())}:${two(date.getMinutes())}`;

const clock = /(?:^|\s)(?:at\s+)?(\d{1,2})(?::(\d{2})\s*(am|pm)?|\s*(am|pm))(?=\s|$)/i;

export type Read = { title: string; due?: Date; hasTime: boolean };

/**
 * Takes the day and the time out of one line: "Call Ana tomorrow 10:00" is "Call Ana", tomorrow at 10.
 * Only words at the end or the start count, so a title may hold a number.
 */
export function readLine(line: string, now: When = new Date()): Read {
  let rest = line.replace(/\s+/g, ' ').trim();
  let hours: number | undefined;
  let minutes = 0;
  const time = clock.exec(rest);
  if (time) {
    const half = (time[3] ?? time[4])?.toLowerCase();
    let hour = Number(time[1]);
    if (half) hour = (hour % 12) + (half === 'pm' ? 12 : 0);
    if (hour < 24 && Number(time[2] ?? 0) < 60) {
      hours = hour;
      minutes = Number(time[2] ?? 0);
      rest = `${rest.slice(0, time.index)}${rest.slice(time.index + time[0].length)}`.trim();
    }
  }
  const today = dayOf(dateAt(now));
  const words = rest.split(' ');
  let day: Day | undefined;
  for (let size = Math.min(3, words.length); size > 0 && !day; size--) {
    for (const fromEnd of [true, false]) {
      const part = (fromEnd ? words.slice(-size) : words.slice(0, size)).join(' ');
      // A bare number or a short word such as "a" is part of the title.
      if (/^\d+$|^(the|a|an|on|in)$/i.test(part)) continue;
      const found = readDay(part.replace(/^(on|by|due) /i, ''), today);
      if (!found) continue;
      day = found;
      rest = (fromEnd ? words.slice(0, -size) : words.slice(size)).join(' ');
      break;
    }
  }
  rest = rest.replace(/\s+(on|by|at|due)$/i, '').trim();
  if (!day && hours === undefined) return { title: rest, hasTime: false };
  return {
    title: rest,
    due: at(day ?? today, hours ?? 0, minutes),
    hasTime: hours !== undefined,
  };
}

export type Quick = { id: string; label: string; date: Date };

/** The times people pick most, from now. */
export function quickTimes(now: When = new Date()): Quick[] {
  const from = dateAt(now);
  const today = dayOf(from);
  const weekday = from.getDay();
  const later = from.getHours() + 3;
  const saturday = (6 - weekday + 7) % 7 || 7;
  const monday = (1 - weekday + 7) % 7 || 7;
  return [
    ...(later < 20 ? [{ id: 'later', label: 'Later today', date: at(today, later) }] : []),
    { id: 'tomorrow', label: 'Tomorrow', date: at(addDays(today, 1), 9) },
    ...(saturday > 1
      ? [{ id: 'weekend', label: 'This weekend', date: at(addDays(today, saturday), 9) }]
      : []),
    ...(monday > 1
      ? [{ id: 'week', label: 'Next week', date: at(addDays(today, monday), 9) }]
      : []),
    { id: 'month', label: 'In two weeks', date: at(addDays(today, 14), 9) },
  ];
}
