'use client';
import { useEffect, useState } from 'react';
import '../../base/keyboard';
import { Tooltip } from '../tooltip/Tooltip';
import '../../base/base.css';
import './TimeAgo.css';

export type TimeAgoProps = {
  /** When it happened. */
  date: Date;
  /** The language, such as "de-DE". Without it, the one of the browser. */
  locale?: string;
};

const minute = 60_000;
const steps = [
  { unit: 'day', ms: 1440 * minute },
  { unit: 'hour', ms: 60 * minute },
  { unit: 'minute', ms: minute },
] as const;

/** "5 minutes ago" for a week, then the date. A press shows the full time. Keep it out of other buttons. */
export function TimeAgo({ date, locale }: TimeAgoProps) {
  const [isFull, setFull] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), minute);
    return () => clearInterval(timer);
  }, []);
  const age = Math.max(0, now - date.getTime());
  const full = date.toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' });
  const step = steps.find(({ ms }) => age >= ms);
  const isThisYear = date.getFullYear() === new Date(now).getFullYear();
  const text =
    age >= 7 * steps[0].ms
      ? date.toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          ...(!isThisYear && { year: 'numeric' }),
        })
      : new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
          step ? -Math.floor(age / step.ms) : 0,
          step?.unit ?? 'second',
        );
  return (
    <time className="part-box part-time-ago" dateTime={date.toISOString()}>
      <Tooltip text={full} off={isFull}>
        <button type="button" onClick={() => setFull(!isFull)}>
          {isFull ? full : text}
          {!isFull && <span className="part-hidden">, {full}</span>}
        </button>
      </Tooltip>
    </time>
  );
}
