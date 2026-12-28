import { addDays, addMonths, dateOf, dayOf, type Day } from './dates';

/* The words it knows are adapted from Batuhan Karasakal's Skills (MIT). See credits.md. */
const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const months =
  'january february march april may june july august september october november december'.split(
    ' ',
  );
const counts: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, six: 6 };

const nameAt = (names: string[], word: string) =>
  word.length < 3 ? -1 : names.findIndex((name) => name.startsWith(word));
const make = (year: number, month: number, date: number): Day | undefined => {
  const made = new Date(year, month - 1, date);
  return made.getMonth() === month - 1 && made.getDate() === date ? dayOf(made) : undefined;
};
const fullYear = (short: string) => Number(short.length === 2 ? `20${short}` : short);
const move = (day: Day, count: number, unit: string) =>
  unit.startsWith('d')
    ? addDays(day, count)
    : unit.startsWith('w')
      ? addDays(day, count * 7)
      : addMonths(day, count * (unit.startsWith('y') ? 12 : 1));

/**
 * The day that a person means by "tomorrow", "next fri", "in 2 weeks", "dec 24", "12/24" or "2027-01-14".
 * A date without a year is the next one to come. When no day after today can be chosen (`max`), it
 * is the last one up to then. Always say back what it understood.
 */
export function readDay(typed: string, today: Day, max?: Day): Day | undefined {
  const text = typed.toLowerCase().replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return undefined;
  const [year = 0, month = 1, date = 1] = today.split('-').map(Number);
  const weekday = dateOf(today).getDay();
  const isPast = !!max && max <= today;
  const [lastYear = 0, lastMonth = 1] = (max ?? today).split('-').map(Number);
  /** The nearest day up to `max`. February 29 can lie eight years back. */
  const lastOf = (dayBack: (back: number) => Day | undefined) =>
    Array.from({ length: 9 }, (_, back) => dayBack(back)).find((day) => day && day <= max!);
  const next = (m: number, d: number) => {
    const here = make(year, m, d);
    if (isPast) return lastOf((back) => make(lastYear - back, m, d));
    return here && here >= today ? here : (make(year + 1, m, d) ?? here);
  };

  if (/^(today|tod|now)$/.test(text)) return today;
  if (/^(tomorrow|tmrw|tmr|tom|tomo)$/.test(text)) return addDays(today, 1);
  if (/^yest(erday)?$/.test(text)) return addDays(today, -1);
  if (/^(end of (the )?month|eom)$/.test(text)) return dayOf(new Date(year, month, 0));
  if (/^(end of (the )?week|eow)$/.test(text)) return addDays(today, (5 - weekday + 7) % 7);
  let found = /^next (week|month|year)$/.exec(text);
  if (found) return move(today, 1, found[1]!);
  found = /^(?:in )?(\d{1,3}|[a-z]+) ?(d|days?|w|weeks?|months?|years?)( ago)?$/.exec(text);
  if (found) {
    const count = Number(found[1]) || counts[found[1]!];
    if (count) return move(today, found[3] ? -count : count, found[2]!);
  }
  found = /^(next |this |last )?([a-z]+)$/.exec(text);
  const named = found ? nameAt(weekdays, found[2]!) : -1;
  if (found && named >= 0) {
    const ahead = (named - weekday + 7) % 7;
    if (found[1] === 'last ') return addDays(today, ahead - 7);
    // "Next Friday" is the one in the next week, from Sunday on.
    if (found[1] === 'next ') return addDays(today, 7 - weekday + named);
    return addDays(today, ahead || (found[1] ? 0 : 7));
  }
  found = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (found) return make(Number(found[1]), Number(found[2]), Number(found[3]));
  found = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?$/.exec(text);
  if (found) {
    const [first, second] = [Number(found[1]), Number(found[2])];
    // Month first, unless only the other order is a date.
    const [m, d] = first > 12 ? [second, first] : [first, second];
    return found[3] ? make(fullYear(found[3]), m, d) : next(m, d);
  }
  const day = '(\\d{1,2})(?:st|nd|rd|th)?';
  const past = new RegExp(`^([a-z]+) ${day}(?: (\\d{4}))?$`).exec(text);
  const turned = new RegExp(`^${day} (?:of )?([a-z]+)(?: (\\d{4}))?$`).exec(text);
  const parts = past ? [past[1], past[2], past[3]] : turned && [turned[2], turned[1], turned[3]];
  if (parts) {
    const m = nameAt(months, parts[0]!) + 1;
    if (m)
      return parts[2] ? make(Number(parts[2]), m, Number(parts[1])) : next(m, Number(parts[1]));
  }
  found = new RegExp(`^(?:the )?${day}$`).exec(text);
  if (!found) return undefined;
  const d = Number(found[1]);
  if (isPast) {
    return lastOf((back) => {
      const start = new Date(lastYear, lastMonth - 1 - back);
      return make(start.getFullYear(), start.getMonth() + 1, d);
    });
  }
  const at = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  return d >= date ? make(year, month, d) : make(at.y, at.m, d);
}
