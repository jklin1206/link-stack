'use client';
import { useId, useState } from 'react';
import {
  colorOf,
  dashOf,
  needsPattern,
  labelsAt,
  movedBy,
  say,
  ticksFor,
  useHeld,
  useMoving,
  type Period,
  type Series,
} from '../../base/chart';
import { ChartFrame, ChartPlot, type Behind } from '../../base/ChartFrame';
import { format as write } from '../format/format';

export type LineChartProps = Behind & {
  title: string;
  /** What the numbers are, such as "Orders for each week". */
  line?: string;
  /** One for each point in time, in order. */
  labels: string[];
  /** One to four lines. */
  series: Series[];
  /** How a number reads, such as `{ style: 'currency', currency: 'USD' }`. */
  format?: Intl.NumberFormatOptions;
  /** A line to compare with, such as a target. */
  limit?: { value: number; name: string };
  /** Fills the area under a single line. */
  area?: boolean;
  height?: number;
  /** A chooser that changes this chart, and nothing else. */
  period?: Period;
  /** New data is on its way. What is there stays until then. */
  loading?: boolean;
  /** What it says when there is nothing to draw. */
  empty?: string;
};

type View = {
  key: string;
  labels: string[];
  series: Series[];
  /** The place of the first label on the long line. */
  start: number;
  /** Which long line. A range that shares no label starts another one. */
  line: number;
  past?: View | undefined;
};

export function LineChart({
  title,
  line,
  labels: given,
  series: givenSeries,
  format,
  limit,
  area,
  height = 220,
  period,
  loading,
  empty,
  hrefOf,
  onOpen,
}: LineChartProps) {
  const { labels, series } = useHeld(loading, { labels: given, series: givenSeries });
  const ticks = ticksFor([
    ...series.flatMap((each) => each.values),
    ...(limit ? [limit.value] : []),
  ]);
  const last = labels.length - 1;
  const clip = useId();
  const key = labels.join('\n');
  // Every point has a place on one long line. A new range moves the view along it, and keeps the shape.
  const [view, setView] = useState<View>({ key, labels, series, start: 0, line: 0 });
  if (view.key !== key) {
    const kept = labels.findIndex((label) => view.labels.includes(label));
    const start = kept < 0 ? 0 : view.start + view.labels.indexOf(labels[kept]!) - kept;
    const isNew = kept < 0;
    setView({
      key,
      labels,
      series,
      start,
      line: isNew ? view.line + 1 : view.line,
      past: isNew ? undefined : { ...view, past: undefined },
    });
  } else if (view.series !== series) setView({ ...view, series });
  const { start, past } = view;
  const moving = useMoving({
    low: ticks[0] ?? 0,
    high: ticks.at(-1) ?? 1,
    [`start ${view.line}`]: start,
    [`end ${view.line}`]: start + last,
    ...Object.fromEntries(
      series.flatMap((each) =>
        each.values.map((value, index) => [`${each.name}\n${labels[index]}`, value]),
      ),
    ),
  });
  const [low, high] = [moving('low'), moving('high')];
  const [from, to] = [moving(`start ${view.line}`), moving(`end ${view.line}`)];
  const isMoving = Math.abs(from - start) + Math.abs(to - start - last) > 0.01;
  const axis = write.axis(ticks, format);
  const written = write.alike(
    series.flatMap((each) => each.values),
    format,
  );
  const left = 8 + Math.max(...ticks.map((tick) => axis(tick).length)) * 7;
  const bottom = height - 24;
  const y = (value: number) => bottom - ((value - low) / (high - low)) * (bottom - 8);
  const colorAt = (index: number) => colorOf(series[index]!, index, series.length === 1);
  const isDashed = needsPattern() && series.length > 1;
  // A short piece of the line itself, with its dashes.
  const mark = (index: number) => {
    const color = colorAt(index);
    const dashes = [
      color,
      `linear-gradient(90deg, ${color} 0 9px, transparent 9px 12px, ${color} 12px)`,
      `repeating-linear-gradient(90deg, ${color} 0 3px, transparent 3px 6px)`,
      `linear-gradient(90deg, ${color} 0 7px, transparent 7px 9px, ${color} 9px 12px, transparent 12px 14px, ${color} 14px)`,
    ];
    const dash = dashes[isDashed ? index % 4 : 0]!;
    return `${index % 4 && isDashed ? dash : `linear-gradient(${color}, ${color})`} center / 100% 3px no-repeat`;
  };
  return (
    <ChartFrame {...{ title, line, labels, series, format, height, period, loading, empty, mark }}>
      {(width) => {
        const right = width - 6;
        const at0 = (place: number) =>
          // One point alone stands in the middle.
          to - from < 0.001 && last < 1
            ? (left + right) / 2
            : left + ((place - from) / Math.max(to - from, 1)) * (right - left);
        const x = (index: number) => at0(start + index);
        const longest = Math.max(0, ...labels.map((label) => label.length));
        // The first and last label stand inward, so their neighbors need half as much again.
        const word = longest * 7 + 8;
        const fit = labelsAt(labels.length, right - left, word * 1.5);
        // The first and the last alone both stand inward, so they need room for two whole words.
        const shown = fit.size === 2 && right - left < word * 2 ? new Set([last]) : fit;
        const step = last > 0 ? (right - left) / last : right - left;
        return (
          <ChartPlot
            {...{ width, labels, hrefOf, onOpen }}
            label={`${title}. ${series
              .map((each) => `${each.name}: ${say(each.values.at(-1) ?? 0, format)} at the end`)
              .join('. ')}.`}
            rest={last}
            since
            indexAt={(offset) =>
              Math.max(0, Math.min(last, Math.round(((offset - left) / (right - left)) * last)))
            }
            spanOf={(index) => {
              const edge = Math.max(left, x(index) - step / 2);
              return [edge, Math.min(width, x(index) + step / 2) - edge];
            }}
            middleOf={x}
            rowsAt={(at) =>
              series.map((each, index) => ({
                name: each.name,
                value: written(each.values[at]),
                mark: mark(index),
                ...movedBy(each.values[at], each.values[at - 1], format),
              }))
            }
          >
            {(at, props) => (
              <svg className="part-hit" width={width} height={height} {...props}>
                {ticks.map((tick) => (
                  <g key={tick}>
                    <line className="part-grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
                    <text x={left - 8} y={y(tick) + 4} textAnchor="end">
                      {axis(tick)}
                    </text>
                  </g>
                ))}
                {labels.map(
                  (label, index) =>
                    shown.has(index) &&
                    x(index) >= left - 1 &&
                    x(index) <= right + 1 && (
                      <text
                        key={label}
                        data-label=""
                        x={x(index)}
                        y={height - 4}
                        textAnchor={
                          last === 0
                            ? 'middle'
                            : index === 0
                              ? 'start'
                              : index === last
                                ? 'end'
                                : 'middle'
                        }
                      >
                        {label}
                      </text>
                    ),
                )}
                {limit && (
                  <>
                    <line
                      className="part-limit"
                      x1={left}
                      x2={right}
                      y1={y(limit.value)}
                      y2={y(limit.value)}
                    />
                    <text x={left + 6} y={y(limit.value) - 6}>
                      {limit.name} {say(limit.value, format)}
                    </text>
                  </>
                )}
                {at !== undefined && (
                  <line
                    className="part-cross"
                    y1={8}
                    y2={bottom}
                    style={{ transform: `translateX(${x(at)}px)` }}
                  />
                )}
                <clipPath id={clip}>
                  <rect x={left - 6} y={-6} width={right - left + 12} height={height} />
                </clipPath>
                {series.map((each, index) => {
                  const own = each.values.map((_, point) => ({
                    place: start + point,
                    value: moving(`${each.name}\n${labels[point]}`),
                  }));
                  // While the view moves, the old points stay until they are out of sight.
                  const old = isMoving && past?.series.find(({ name }) => name === each.name);
                  const all = old
                    ? [
                        ...own,
                        ...old.values
                          .map((value, point) => ({ place: past!.start + point, value }))
                          .filter(({ place }) => place < start || place > start + last),
                      ].sort((a, b) => a.place - b.place)
                    : own;
                  const points = all.map(({ place, value }) => `${at0(place)},${y(value)}`);
                  const color = colorAt(index);
                  const end = Math.min(at ?? each.values.length - 1, each.values.length - 1);
                  return (
                    <g key={each.name} clipPath={isMoving ? `url(#${clip})` : undefined}>
                      {area && series.length === 1 && (
                        <path
                          d={`M${at0(all[0]?.place ?? 0)},${y(low)}L${points.join('L')}L${at0(all.at(-1)?.place ?? 0)},${y(low)}z`}
                          fill={color}
                          opacity={0.1}
                        />
                      )}
                      <polyline
                        points={points.join(' ')}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        strokeDasharray={isDashed ? dashOf(index) : undefined}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                      {each.values.length > 0 && (
                        <circle
                          className="part-dot"
                          cx={x(end)}
                          cy={y(moving(`${each.name}\n${labels[end]}`))}
                          r={5}
                          fill={color}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </ChartPlot>
        );
      }}
    </ChartFrame>
  );
}
