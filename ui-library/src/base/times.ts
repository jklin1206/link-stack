import { format } from '../components/format/format';

/** Minutes from midnight of a 24-hour time such as "14:30". */
export const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
export const timeOf = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
/** "2:30 PM", from minutes or from "14:30". */
export const sayTime = (time: number | string) =>
  format.time(new Date(2000, 0, 1, 0, typeof time === 'string' ? minutesOf(time) : time));
/** "9:00 – 9:45 AM": the part of the day shows once when both share it. */
export const sayTimes = (from: number, to: number) => {
  const [first, last] = [sayTime(from), sayTime(to)];
  const half = last.slice(-3);
  return `${first.endsWith(half) ? first.slice(0, -3) : first} – ${last}`;
};
/** "45 min", "1 h" or "1 h 30 min". */
export const sayLength = (minutes: number) => {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours ? `${hours} h` : '', rest || !hours ? `${rest} min` : ''].filter(Boolean).join(' ');
};
