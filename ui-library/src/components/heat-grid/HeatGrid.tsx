'use client';
import { useState, type CSSProperties } from 'react';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format, type PluralForms } from '../format/format';
import { Skeleton } from '../skeleton/Skeleton';
import { sayTime } from '../../base/times';
import '../../base/base.css';
import '../../base/keyboard';
import './HeatGrid.css';

export type HeatGridProps = {
  /** Such as "Busiest hours". */
  label: string;
  /** The names of the rows, such as the weekdays. */
  days: string[];
  /** The hours of the columns, from 0 to 23. */
  hours: number[];
  /** A row for each day, a number for each hour. */
  values: number[][];
  /** The words of one value, such as `{ one: "# visit", other: "# visits" }`. */
  unit: PluralForms;
  loading?: boolean;
  problem?: string;
  onRetry?: () => void;
};

const hourName = (hour: number) => sayTime(hour * 60).replace(':00', '');

export function HeatGrid({
  label,
  days,
  hours,
  values,
  unit,
  loading,
  problem,
  onRetry,
}: HeatGridProps) {
  const [active, setActive] = useState<[number, number]>([0, 0]);
  const [over, setOver] = useState<[number, number]>();
  const most = Math.max(0, ...values.flat());
  let top: [number, number] = [0, 0];
  for (const [d, row] of values.entries()) {
    for (const [h, value] of row.entries()) {
      if (value > (values[top[0]]?.[top[1]] ?? 0)) top = [d, h];
    }
  }
  const say = ([d, h]: [number, number]) =>
    `${days[d]} ${hourName(hours[h]!)}: ${format.plural(values[d]?.[h] ?? 0, unit)}`;

  if (problem) {
    return (
      <EmptyState icon="warning" title={problem}>
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
      </EmptyState>
    );
  }
  if (loading) return <Skeleton shape="card" count={2} label={`Loading ${label}`} />;
  if (!days.length || !hours.length || !values.flat().length) {
    return <EmptyState icon="chart" title="No data yet" />;
  }
  if (!most) {
    return (
      <EmptyState icon="chart" title={unit.none ?? 'All hours are at zero'}>
        {label}
      </EmptyState>
    );
  }

  return (
    <figure className="part-box part-heat" aria-label={label}>
      <figcaption>
        <span>{label}</span>
        <strong role="status">{over ? say(over) : `Peak ${say(top)}`}</strong>
      </figcaption>
      <div
        className="part-cells"
        role="group"
        aria-label={`${label}. Arrows move between hours.`}
        style={{ '--part-days': days.length, '--part-hours': hours.length } as CSSProperties}
        onPointerLeave={() => setOver(undefined)}
        onKeyDown={(event) => {
          const by: Record<string, [number, number]> = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
          };
          const move = by[event.key];
          if (!move) return;
          event.preventDefault();
          // Narrow, the grid stands on its side.
          const isTall = event.currentTarget.parentElement!.offsetWidth < 480;
          const [down, side] = isTall ? [move[1], move[0]] : move;
          const next: [number, number] = [
            Math.min(days.length - 1, Math.max(0, active[0] + down)),
            Math.min(hours.length - 1, Math.max(0, active[1] + side)),
          ];
          setActive(next);
          event.currentTarget
            .querySelector<HTMLElement>(`[data-at="${next[0]}-${next[1]}"]`)
            ?.focus();
        }}
      >
        {days.map((day, d) => (
          <span
            key={day}
            className="part-day"
            style={{ '--part-d': d + 2 } as CSSProperties}
            aria-hidden="true"
          >
            {day}
          </span>
        ))}
        {hours.map((hour, h) => (
          <span
            key={hour}
            className="part-hour"
            style={{ '--part-h': h + 2 } as CSSProperties}
            aria-hidden="true"
          >
            {hourName(hour)}
          </span>
        ))}
        {days.map((day, d) =>
          hours.map((hour, h) => (
            <button
              key={`${day}-${hour}`}
              type="button"
              data-at={`${d}-${h}`}
              tabIndex={d === active[0] && h === active[1] ? 0 : -1}
              aria-label={say([d, h])}
              data-peak={d === top[0] && h === top[1] ? '' : undefined}
              style={
                {
                  '--part-d': d + 2,
                  '--part-h': h + 2,
                  '--part-heat': `${values[d]?.[h] ? 12 + (values[d][h] / most) * 88 : 0}%`,
                } as CSSProperties
              }
              onPointerEnter={() => setOver([d, h])}
              onClick={() => setOver([d, h])}
              onFocus={() => {
                setActive([d, h]);
                setOver([d, h]);
              }}
              onBlur={() => setOver(undefined)}
            >
              {values[d]?.[h] ? <span>{format.compact(values[d][h])}</span> : null}
            </button>
          )),
        )}
      </div>
      <div className="part-hidden">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {hours.map((hour) => (
                <th key={hour} scope="col">
                  {hourName(hour)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day, d) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                {hours.map((hour, h) => (
                  <td key={hour}>{format.count(values[d]?.[h] ?? 0)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
