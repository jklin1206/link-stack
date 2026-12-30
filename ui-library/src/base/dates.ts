import { useState } from 'react';
import { keepDay } from '../components/format/format';
import { skipsMotion } from './motion';

/** A day without a time, such as "2027-01-14". It never shifts with the time zone. */
export type Day = string;

const two = (value: number) => String(value).padStart(2, '0');
export const dayOf = (date: Date): Day =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const useToday = () => useState(() => dayOf(new Date()))[0];
export const dateOf = (day: Day) => {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};
export const addDays = (day: Day, count: number) => {
  const date = dateOf(day);
  date.setDate(date.getDate() + count);
  return dayOf(date);
};
/** The same date in another month, or its last day when the month is shorter. */
export const addMonths = (day: Day, count: number) => {
  const date = dateOf(day);
  const last = new Date(date.getFullYear(), date.getMonth() + count + 1, 0);
  return dayOf(
    new Date(last.getFullYear(), last.getMonth(), Math.min(date.getDate(), last.getDate())),
  );
};
/** "Jan 14", with the year only when it is not the year of `today`. */
export const sayDay = (
  day: Day,
  options: Intl.DateTimeFormatOptions = {},
  today: Day = dayOf(new Date()),
) =>
  keepDay(
    dateOf(day).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
      ...options,
    }),
  );
/**
 * "Jan 5 – 9" or "Dec 21, 2026 – Jan 8, 2027": what both days share shows once, and the year only
 * when one of them is not in the year of `today`. A line can break after the dash, never inside a date.
 */
export const sayDays = (from: Day, to: Day, today: Day = dayOf(new Date())) => {
  const isThisYear = [from, to].every((day) => day.slice(0, 4) === today.slice(0, 4));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(!isThisYear && { year: 'numeric' }),
  })
    .formatRange(dateOf(from), dateOf(to))
    .replace(/\s/g, '\u00a0')
    .replace(/–\u00a0(?=\p{L})/u, '– ');
};
/** New days or a new month come in from the side they are on: 1 is later, -1 earlier. */
export const slideIn = (boxes: Iterable<Element>, by: number) => {
  if (skipsMotion()) return;
  for (const box of boxes) {
    box.animate(
      [
        { opacity: 0, translate: `${Math.sign(by) * 16}px 0` },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    );
  }
};
/** Both ends count, so one day is 1. */
export const daysIn = (from: Day, to: Day) =>
  Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000) + 1;
