'use client';
import { useState } from 'react';
import { Button, Problem } from '../../base/Controls';
import { sayDay, useToday, type Day } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { Select } from '../select/Select';
import { minutesOf, sayTime } from '../../base/times';
import { useTasks } from '../../base/useTasks';
import { WeekStrip, type DayRoom } from '../week-strip/WeekStrip';
import './SlotPicker.css';

export type Slot = {
  /** 24-hour time, such as "14:30". */
  time: string;
  /** Somebody else has it now. It stays in place, struck out. */
  taken?: boolean;
  /** A short fact, such as "with Ivo". */
  note?: string;
  /** Why it is taken, such as "Oven in use". Without it, "Taken". */
  why?: string;
  /** Outside working hours. These stay folded behind one entry. */
  outside?: boolean;
};

export type SlotPickerProps = {
  days: DayRoom[];
  day?: Day | undefined;
  onDayChange: (day: Day) => void;
  /** The times of the chosen day. */
  slots?: Slot[] | undefined;
  value?: string | undefined;
  onChange: (time: string) => void;
  /** Such as "Europe/Berlin". */
  timeZone?: string;
  /** With these, the person can change the zone. */
  timeZones?: string[];
  onTimeZoneChange?: (zone: string) => void;
  /** Offers a place on the list when the day is full. */
  onWaitlist?: (day: Day) => void | Promise<void>;
  /** The times are on their way. */
  loading?: boolean;
  problem?: string;
  onRetry?: () => void;
  /** It defaults to the clock. */
  today?: Day;
};

const zoneName = (zone: string) => `${zone.split('/').at(-1)!.replaceAll('_', ' ')} time`;
const parts = [
  { name: 'Night', from: 0, to: 5 * 60 },
  { name: 'Morning', from: 5 * 60, to: 12 * 60 },
  { name: 'Afternoon', from: 12 * 60, to: 17 * 60 },
  { name: 'Evening', from: 17 * 60, to: 24 * 60 },
];

export function SlotPicker({
  days,
  day,
  onDayChange,
  slots,
  value,
  onChange,
  timeZone,
  timeZones,
  onTimeZoneChange,
  onWaitlist,
  loading,
  problem,
  onRetry,
  today: given,
}: SlotPickerProps) {
  const now = useToday();
  const today = given ?? now;
  /** The day whose outside hours are open. */
  const [unfolded, setUnfolded] = useState<Day>();
  const isUnfolded = unfolded !== undefined && unfolded === day;
  const outside = slots?.filter((slot) => slot.outside).length ?? 0;
  const listed = slots?.filter((slot) => !slot.outside || isUnfolded || slot.time === value);
  const { isBusy, failure, run } = useTasks();
  const [waiting, setWaiting] = useState<Day[]>([]);
  const room = days.find((each) => each.day === day)?.room;
  const isFull = room === 'full' || (slots !== undefined && slots.every((slot) => slot.taken));
  const lost = value !== undefined && slots?.some((slot) => slot.time === value && slot.taken);
  const next = days.find(
    (each) => day && each.day > day && each.room !== 'full' && each.room !== 'closed',
  );
  const said = day ? sayDay(day, { weekday: 'long', month: 'long' }, today) : '';

  return (
    <div className="part-box part-slot-picker">
      <WeekStrip
        days={days}
        value={day}
        onChange={onDayChange}
        fullOpens={Boolean(onWaitlist)}
        today={today}
      />
      {lost && <Problem>{sayTime(value)} was just taken. Choose another time.</Problem>}
      {problem ? (
        <EmptyState icon="warning" title={problem}>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </EmptyState>
      ) : !day ? (
        <p className="part-hint">Choose a day to see its times.</p>
      ) : loading || (!slots && !isFull) ? (
        <div className="part-loading" role="status" aria-label="Loading times">
          {Array.from({ length: 8 }, (_, at) => (
            <span key={at} />
          ))}
        </div>
      ) : isFull ? (
        <EmptyState
          icon={waiting.includes(day) ? 'check' : 'calendar'}
          title={waiting.includes(day) ? 'You are on the waitlist' : `${said} is full`}
          {...(waiting.includes(day) && { line: 'A message comes when a time opens.' })}
        >
          {onWaitlist && !waiting.includes(day) && (
            <Button
              busy={isBusy(day)}
              onClick={() =>
                run(
                  day,
                  () => onWaitlist(day),
                  () => setWaiting([...waiting, day]),
                )
              }
            >
              Join the waitlist
            </Button>
          )}
          {next && (
            <Button quiet onClick={() => onDayChange(next.day)}>
              Next free: {sayDay(next.day, { weekday: 'short' }, today)}
            </Button>
          )}
          {failure(day) && <Problem>{failure(day)}</Problem>}
        </EmptyState>
      ) : (
        <div role="group" aria-label={`Times on ${said}`} className="part-times">
          {parts.map((part) => {
            const own = listed!.filter(
              (slot) => minutesOf(slot.time) >= part.from && minutesOf(slot.time) < part.to,
            );
            if (!own.length) return null;
            return (
              <section key={part.name}>
                <h3>{part.name}</h3>
                <div>
                  {own.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      aria-pressed={slot.time === value && !slot.taken}
                      aria-disabled={slot.taken || undefined}
                      onClick={() => !slot.taken && onChange(slot.time)}
                    >
                      <strong>{sayTime(slot.time)}</strong>
                      {(slot.taken || slot.note || slot.outside) && (
                        <span>
                          {slot.taken ? (slot.why ?? 'Taken') : (slot.note ?? 'Outside hours')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          {outside > 0 && (
            <Button
              quiet
              aria-expanded={isUnfolded}
              onClick={() => setUnfolded(isUnfolded ? undefined : day)}
            >
              {isUnfolded ? 'Hide' : 'Show'}{' '}
              {format.plural(outside, { one: '# time', other: '# times' })} outside working hours
            </Button>
          )}
        </div>
      )}
      {timeZone &&
        (timeZones && onTimeZoneChange ? (
          <Select
            label="Time zone"
            hideLabel
            icon="clock"
            options={timeZones.map((zone) => ({ value: zone, label: zoneName(zone) }))}
            value={timeZone}
            onChange={onTimeZoneChange}
          />
        ) : (
          <p className="part-hint">Times are in {zoneName(timeZone)}.</p>
        ))}
    </div>
  );
}
