'use client';
import { useId } from 'react';
import {
  colorOf,
  labelsAt,
  movedBy,
  say,
  sayShort,
  ticksFor,
  useHeld,
  useMoving,
  type Period,
  type Series,
  needsPattern,
} from '../../base/chart';
import { ChartFrame, ChartPlot, type Behind } from '../../base/ChartFrame';
import { format as write, shortenMiddle } from '../format/format';

export type BarChartProps = Behind & {
  title: string;
  line?: string;
  labels: string[];
  /** One set of bars, or more to stack or to put side by side. */
  series: Series[];
  /** Puts the series on top of each other, to show parts of a whole. */
  stacked?: boolean;
  format?: Intl.NumberFormatOptions;
  height?: number;
  /** The labels are points in time, in order. A reading then says the change. */
  overTime?: boolean;
  /** A chooser that changes this chart, and nothing else. */
  period?: Period;
  /** New data is on its way. What is there stays until then. */
  loading?: boolean;
  /** What it says when there is nothing to draw. */
  empty?: string;
};

/** Square at the baseline, round at the end of the data. */
const column = (x: number, base: number, end: number, width: number, isRound: boolean) => {
  const way = Math.sign(end - base);
  const r = isRound ? Math.min(4, width / 2, Math.abs(end - base)) : 0;
  return `M${x},${base}V${end - way * r}Q${x},${end} ${x + r},${end}H${x + width - r}Q${x + width},${end} ${x + width},${end - way * r}V${base}z`;
};
const gap = 2;
/** The way each series is striped, for `needsPattern`. */
const slants = [undefined, 45, 0, 90, 135, 45];

export function BarChart({
  title,
  line,
  labels: given,
  series: givenSeries,
  stacked,
  format,
  height = 220,
  overTime = false,
  period,
  loading,
  empty,
  hrefOf,
  onOpen,
}: BarChartProps) {
  const { labels, series } = useHeld(loading, { labels: given, series: givenSeries });
  const id = useId();
  const totals = labels.map((_, index) =>
    series.reduce((sum, each) => sum + (each.values[index] ?? 0), 0),
  );
  const sumOf = (index: number, way: 1 | -1) =>
    series.reduce((sum, each) => sum + way * Math.max(0, way * (each.values[index] ?? 0)), 0);
  const ticks = ticksFor(
    stacked
      ? labels.flatMap((_, index) => [sumOf(index, 1), sumOf(index, -1)])
      : series.flatMap((each) => each.values),
  );
  const moving = useMoving({
    low: ticks[0] ?? 0,
    high: ticks.at(-1) ?? 1,
    ...Object.fromEntries(
      series.flatMap((each) =>
        labels.map((label, index) => [`${each.name}\n${label}`, each.values[index] ?? 0]),
      ),
    ),
  });
  const [low, high] = [moving('low'), moving('high')];
  const axis = write.axis(ticks, format);
  const written = write.alike(
    series.flatMap((each) => each.values),
    format,
  );
  const left = 8 + Math.max(...ticks.map((tick) => axis(tick).length)) * 7;
  const bottom = height - 24;
  const foot = (ticks[0] ?? 0) < 0 ? bottom - 18 : bottom;
  const y = (value: number) => foot - ((value - low) / (high - low)) * (foot - 18);
  const last = labels.length - 1;
  const best = Math.max(...totals);
  const total = stacked || series.length === 1;
  const spoken =
    total && labels.length
      ? ` Highest: ${labels[totals.indexOf(best)]}, ${say(best, format)}. Last: ${labels[last]}, ${say(totals[last] ?? 0, format)}.`
      : '';
  const hasPattern = needsPattern();
  const isStriped = (order: number) =>
    hasPattern && series.length > 1 && slants[order % 6] !== undefined;
  const fillOf = (order: number) =>
    isStriped(order) ? `url(#${id}-${order})` : colorOf(series[order]!, order, series.length === 1);
  const mark = (order: number) => {
    const color = colorOf(series[order]!, order, series.length === 1);
    return isStriped(order)
      ? `repeating-linear-gradient(${slants[order % 6]! + 90}deg, ${color} 0 3px, var(--part-face) 3px 4px)`
      : color;
  };

  return (
    <ChartFrame {...{ title, line, labels, series, format, height, period, loading, empty, mark }}>
      {(width) => {
        const band = (width - left) / Math.max(labels.length, 1);
        const across = stacked ? 1 : series.length;
        const thick = Math.min(24, (band * 0.72 - gap * (across - 1)) / across);
        const group = thick * across + gap * (across - 1);
        const start = (index: number) => left + band * index + (band - group) / 2;
        const middle = (index: number) => left + band * (index + 0.5);
        const longest = Math.max(0, ...labels.map((label) => label.length));
        const slot = Math.min(longest, 12) * 7 + 8;
        // A label at an edge stands inward, so its neighbor needs half as much again.
        const isInward = left + band / 2 < slot / 2;
        const shown = labelsAt(labels.length, band * last, isInward ? slot * 1.5 : slot);
        const indexes = [...shown].sort((a, b) => a - b);
        const apart = Math.min(...indexes.slice(1).map((index, n) => index - indexes[n]!));
        // A long name loses its middle, never its place.
        const room = Math.min(Number.isFinite(apart) ? band * apart : width, width / 2);
        const most = Math.max(4, Math.floor((room - 8) / 7));
        return (
          <ChartPlot
            {...{ width, labels, hrefOf, onOpen }}
            label={`${title}. ${labels.length} ${labels.length === 1 ? 'bar' : 'bars'}.${spoken}`}
            rest={overTime ? Math.max(0, last) : 0}
            since={overTime}
            indexAt={(x) => Math.max(0, Math.min(last, Math.floor((x - left) / band)))}
            spanOf={(index) => [left + band * index, band]}
            middleOf={middle}
            rowsAt={(at) =>
              series.map((each, order) => ({
                name: each.name,
                value: written(each.values[at]),
                mark: mark(order),
                ...(overTime && movedBy(each.values[at], each.values[at - 1], format)),
              }))
            }
          >
            {(at, props) => (
              <svg className="part-hit" width={width} height={height} {...props}>
                <defs>
                  {series.map(
                    (each, order) =>
                      isStriped(order) && (
                        <pattern
                          key={each.name}
                          id={`${id}-${order}`}
                          width={5}
                          height={5}
                          patternUnits="userSpaceOnUse"
                          patternTransform={`rotate(${slants[order % 6]})`}
                        >
                          <rect
                            width={5}
                            height={5}
                            fill={colorOf(each, order, series.length === 1)}
                          />
                          <rect width={1.5} height={5} fill="var(--part-face)" />
                        </pattern>
                      ),
                  )}
                </defs>
                {ticks.map((tick) => (
                  <g key={tick}>
                    <line className="part-grid" x1={left} x2={width} y1={y(tick)} y2={y(tick)} />
                    <text x={left - 8} y={y(tick) + 4} textAnchor="end">
                      {axis(tick)}
                    </text>
                  </g>
                ))}
                {labels.map((label, index) => {
                  const reached = { up: 0, down: 0 };
                  const isFaint = at !== undefined && at !== index;
                  const text = shortenMiddle(label, most);
                  const half = (text.length * 7) / 2;
                  const anchor =
                    middle(index) - half < 0
                      ? 'start'
                      : middle(index) + half > width
                        ? 'end'
                        : 'middle';
                  return (
                    <g key={label}>
                      {series.map((each, order) => {
                        const value = moving(`${each.name}\n${label}`);
                        if (!value) return null;
                        const way = value > 0 ? 'up' : 'down';
                        const isTop =
                          !stacked ||
                          series
                            .slice(order + 1)
                            .every((other) => (other.values[index] ?? 0) * value <= 0);
                        const x = start(index) + (stacked ? 0 : order * (thick + gap));
                        const from = stacked ? reached[way] : 0;
                        reached[way] = from + value;
                        const away = value > 0 ? -1 : 1;
                        const base = y(from) + (from ? away * gap : 0);
                        const tall = Math.max(1, Math.abs(y(from + value) - base));
                        return (
                          <path
                            key={each.name}
                            className="part-bar"
                            opacity={isFaint ? 0.45 : 1}
                            d={column(x, base, base + away * tall, thick, isTop)}
                            fill={fillOf(order)}
                          />
                        );
                      })}
                      {series.length === 1 && best > 0 && totals[index] === best && (
                        <text
                          className="part-value-label"
                          x={start(index) + group / 2}
                          y={y(best) - 6}
                          textAnchor="middle"
                        >
                          {sayShort(best, format)}
                        </text>
                      )}
                      {shown.has(index) && (
                        <text
                          data-label=""
                          x={anchor === 'start' ? 0 : anchor === 'end' ? width : middle(index)}
                          y={height - 4}
                          textAnchor={anchor}
                        >
                          {text}
                        </text>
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
