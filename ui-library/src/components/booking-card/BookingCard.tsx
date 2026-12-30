'use client';
import type { ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Tag, type Tone } from '../../base/Controls';
import { sayDay, useToday, type Day } from '../../base/dates';
import { minutesOf, sayLength, sayTime, sayTimes } from '../../base/times';
import './BookingCard.css';

export type BookingCardProps = {
  day: Day;
  /** 24-hour time, such as "14:30". */
  time: string;
  minutes?: number;
  /** The service. */
  title: string;
  /** Who does it, or who comes. */
  person?: string | { name: string; src?: string };
  /** Short facts, such as the place and the price. */
  facts?: string[];
  state?: { name: string; tone?: Tone };
  /** Buttons, such as Change and Cancel. */
  children?: ReactNode;
  /** It is over or cancelled, so it reads quieter. */
  past?: boolean;
  /** It defaults to the clock. */
  today?: Day;
};

export function BookingCard({
  day,
  time,
  minutes,
  title,
  person,
  facts = [],
  state,
  children,
  past,
  today: given,
}: BookingCardProps) {
  const now = useToday();
  const today = given ?? now;
  const who = typeof person === 'string' ? { name: person } : person;
  const start = minutesOf(time);
  return (
    <article className="part-box part-booking-card" data-past={past ? '' : undefined}>
      <time
        dateTime={`${day}T${time}`}
        aria-label={sayDay(day, { weekday: 'long', month: 'long' }, today)}
      >
        <span>{sayDay(day, { day: undefined, year: undefined })}</span>
        <strong>{sayDay(day, { month: undefined, year: undefined })}</strong>
        <span>
          {sayDay(day, { weekday: 'short', month: undefined, day: undefined, year: undefined })}
        </span>
        {day.slice(0, 4) !== today.slice(0, 4) && <span>{day.slice(0, 4)}</span>}
      </time>
      <div className="part-about">
        <div className="part-head">
          <h3>{title}</h3>
          {state && <Tag tone={state.tone}>{state.name}</Tag>}
        </div>
        <p>
          {minutes ? `${sayTimes(start, start + minutes)} · ${sayLength(minutes)}` : sayTime(time)}
        </p>
        {facts.length > 0 && <p>{facts.join(' · ')}</p>}
        {who && (
          <p className="part-who">
            <Avatar
              size="small"
              name={who.name}
              {...('src' in who && who.src && { src: who.src })}
            />
            {who.name}
          </p>
        )}
        {children && <div className="part-actions">{children}</div>}
      </div>
    </article>
  );
}
