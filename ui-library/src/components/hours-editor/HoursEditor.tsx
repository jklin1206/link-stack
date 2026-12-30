'use client';
import { Problem } from '../../base/Controls';
import { daysIn, sayDay, sayDays, useToday, type Day } from '../../base/dates';
import { DateRange } from '../date-range/DateRange';
import type { WorkingHours } from '../day-calendar/DayCalendar';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { Menu } from '../menu/Menu';
import { Switch } from '../switch/Switch';
import { TimeField } from '../time-field/TimeField';
import { minutesOf, sayTime, timeOf } from '../../base/times';
import './HoursEditor.css';

export type AwayRange = { from: Day; to: Day; note?: string };

export type HoursEditorProps = {
  /** The spans of each weekday, 0 for Sunday. A day without a span is closed. */
  hours: WorkingHours;
  onHoursChange: (hours: WorkingHours) => void;
  /** Time off. Leave both out to show only the week. */
  away?: AwayRange[];
  onAwayChange?: (away: AwayRange[]) => void;
  /** Days with visits, to warn when time off covers them. */
  booked?: Day[];
  /** Minutes between two choices. */
  step?: 15 | 30 | 60;
  /** The first day of the list, 0 for Sunday. */
  starts?: number;
  /** It defaults to the clock. */
  today?: Day;
};

type Span = [string, string];

const nameOf = (weekday: number) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date(2023, 0, 1 + weekday));

/** What is wrong with a span, beside the other spans of its day. */
function wrong(spans: Span[], at: number) {
  const [from, to] = spans[at]!;
  const [start, end] = [minutesOf(from), minutesOf(to)];
  if (end <= start) return 'The end is before the start.';
  const clash = spans.find(
    ([a, b], other) => other < at && start < minutesOf(b) && end > minutesOf(a),
  );
  return clash && `This overlaps ${sayTime(clash[0])} to ${sayTime(clash[1])}.`;
}

export function HoursEditor({
  hours,
  onHoursChange,
  away,
  onAwayChange,
  booked = [],
  step = 30,
  starts = 1,
  today: given,
}: HoursEditorProps) {
  const now = useToday();
  const today = given ?? now;
  const week = Array.from({ length: 7 }, (_, at) => (starts + at) % 7);
  const set = (days: number[], spans: Span[]) => {
    const next = { ...hours };
    for (const day of days) next[day] = spans.map(([from, to]) => [from, to]);
    onHoursChange(next);
  };
  const add = (day: number) => {
    const spans = hours[day] ?? [];
    const last = spans.at(-1);
    const from = last ? Math.min(minutesOf(last[1]) + 60, 22 * 60) : 9 * 60;
    set(
      [day],
      [...spans, [timeOf(from), timeOf(Math.min(from + (last ? 180 : 480), 23 * 60 + 30))]],
    );
  };
  return (
    <div className="part-box part-hours-editor">
      <section aria-label="Working hours">
        <h3>Working hours</h3>
        <ul>
          {week.map((day) => {
            const spans = hours[day] ?? [];
            const name = nameOf(day);
            return (
              <li key={day} aria-label={name}>
                <Switch
                  label={name}
                  checked={spans.length > 0}
                  onChange={(open) => (open ? add(day) : set([day], []))}
                />
                <div className="part-spans">
                  {!spans.length && <span className="part-closed">Closed</span>}
                  {spans.map(([from, to], at) => {
                    const problem = wrong(spans, at);
                    const change = (span: Span) =>
                      set(
                        [day],
                        spans.map((each, other) => (other === at ? span : each)),
                      );
                    return (
                      <div key={at} className="part-span" data-wrong={problem ? '' : undefined}>
                        <TimeField
                          label={`${name} from`}
                          hideLabel
                          step={step}
                          value={from}
                          onChange={(value) => change([value, to])}
                        />
                        <span>to</span>
                        <TimeField
                          label={`${name} to`}
                          hideLabel
                          step={step}
                          value={to}
                          onChange={(value) => change([from, value])}
                        />
                        <IconButton
                          icon="cross"
                          label={`Remove ${sayTime(from)} on ${name}`}
                          onClick={() =>
                            set(
                              [day],
                              spans.filter((_, other) => other !== at),
                            )
                          }
                        />
                        {problem && <Problem>{problem}</Problem>}
                      </div>
                    );
                  })}
                </div>
                <div className="part-tools">
                  {spans.length > 0 && (
                    <>
                      <IconButton
                        icon="add"
                        label={`Add hours on ${name}`}
                        onClick={() => add(day)}
                      />
                      <Menu
                        align="end"
                        trigger={<IconButton icon="copy" label={`Copy ${name} to other days`} />}
                        items={[
                          { label: 'Monday to Friday', onPress: () => set([1, 2, 3, 4, 5], spans) },
                          { label: 'Every day', onPress: () => set(week, spans) },
                          {
                            group: 'One day',
                            items: week
                              .filter((other) => other !== day)
                              .map((other) => ({
                                label: nameOf(other),
                                onPress: () => set([other], spans),
                              })),
                          },
                        ]}
                      />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {away && onAwayChange && (
        <section aria-label="Time off">
          <h3>Time off</h3>
          {!away.length && <p className="part-hint">No time off planned.</p>}
          <ul>
            {away.map((range, at) => {
              const covered = booked.filter((day) => day >= range.from && day <= range.to).length;
              const twice = away.some(
                (other, before) => before < at && range.from <= other.to && range.to >= other.from,
              );
              const said =
                range.from === range.to
                  ? sayDay(range.from, { weekday: 'short' }, today)
                  : sayDays(range.from, range.to, today);
              return (
                <li key={`${range.from}-${range.to}`} className="part-away">
                  <span>
                    <strong>{said}</strong>
                    <span>
                      {format.plural(daysIn(range.from, range.to), {
                        one: '# day',
                        other: '# days',
                      })}
                      {range.note && ` · ${range.note}`}
                    </span>
                    {covered > 0 && (
                      <span data-warn>
                        {format.plural(covered, {
                          one: '# booked day is in this time',
                          other: '# booked days are in this time',
                        })}
                        . Move those visits.
                      </span>
                    )}
                    {twice && <span data-warn>This overlaps other time off.</span>}
                  </span>
                  <IconButton
                    icon="trash"
                    label={`Remove time off ${said}`}
                    onClick={() => onAwayChange(away.filter((_, other) => other !== at))}
                  />
                </li>
              );
            })}
          </ul>
          <div className="part-add">
            <DateRange
              label="Add time off"
              placeholder="Choose the days off"
              value={undefined}
              today={today}
              onChange={(range) =>
                onAwayChange([...away, range].sort((a, b) => a.from.localeCompare(b.from)))
              }
            />
          </div>
        </section>
      )}
    </div>
  );
}
