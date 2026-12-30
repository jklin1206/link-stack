'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './base.css';
import { pointAfter, type Period, type Series } from './chart';
import { format as write } from '../components/format/format';
import './keyboard';
import { SegmentedControl } from '../components/segmented-control/SegmentedControl';
import { Skeleton } from '../components/skeleton/Skeleton';
import './ChartFrame.css';

export type ChartFrameProps = {
  title: string;
  /** What the numbers are, such as "Orders for each week". */
  line?: string | undefined;
  labels: string[];
  series: Series[];
  format?: Intl.NumberFormatOptions | undefined;
  height: number;
  /** Draws the plot once the width is known. */
  children: (width: number) => ReactNode;
  /** A chooser that changes this chart, and nothing else. */
  period?: Period | undefined;
  /** New data is on its way. What is there stays until then. */
  loading?: boolean | undefined;
  /** What it says when there is nothing to draw. */
  empty?: string | undefined;
  /** The mark of a series in the legend, the same as in the plot. */
  mark?: ((at: number) => string) | undefined;
};

/** The title, the legend and the table of numbers that every chart has. */
export function ChartFrame({
  title,
  line,
  labels,
  series,
  format,
  height,
  children,
  period,
  loading,
  empty = 'No data yet',
  mark,
}: ChartFrameProps) {
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [isTable, setTable] = useState(false);
  const values = series.flatMap((each) => each.values);
  const isEmpty = !labels.length || !values.length;
  const note = isEmpty
    ? undefined
    : values.every((value) => value === 0)
      ? 'All values are zero.'
      : labels.length === 1
        ? 'Only one value so far.'
        : undefined;
  const written = write.alike(values, format);
  useLayoutEffect(() => {
    if (!plot.current) return;
    const sizes = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    sizes.observe(plot.current);
    return () => sizes.disconnect();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The table takes the plot away.
  }, [isTable, isEmpty]);

  return (
    <figure
      className="part-panel part-chart"
      aria-label={title}
      aria-busy={loading ? true : undefined}
    >
      <figcaption>
        <strong>{title}</strong>
        {!isEmpty && (
          <button type="button" aria-pressed={isTable} onClick={() => setTable(!isTable)}>
            {isTable ? 'Chart' : 'Table'}
          </button>
        )}
        {line && <p>{line}</p>}
        {note && <p>{note}</p>}
        {period && (
          <div className="part-period">
            <SegmentedControl {...period} label={`Period of ${title}`} />
          </div>
        )}
        {series.length > 1 && !isTable && !isEmpty && (
          <ul>
            {series.map((each, at) => (
              <li key={each.name}>
                <i style={{ background: mark?.(at) }} />
                {each.name}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      {isEmpty ? (
        <div className="part-none" style={{ height }}>
          {loading ? <Skeleton shape="lines" count={4} label={`Loading ${title}`} /> : empty}
        </div>
      ) : isTable ? (
        <div className="part-scroll" style={{ height }}>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="part-hidden">Label</span>
                </th>
                {series.map((each) => (
                  <th key={each.name} scope="col">
                    {each.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((label, at) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {series.map((each) => (
                    <td key={each.name}>{written(each.values[at])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={plot} className="part-plot" style={{ height }}>
          {width > 0 && children(width)}
        </div>
      )}
      {loading && !isEmpty && (
        <span className="part-hidden" role="status">
          Loading {title}
        </span>
      )}
    </figure>
  );
}

type Row = { name: string; value: string; mark: string; change?: string | undefined };

export function ChartTip({
  x,
  width,
  title,
  since,
  rows,
}: {
  x: number;
  width: number;
  title: string;
  /** What the changes are measured from, such as "Nov 30". */
  since?: string | undefined;
  rows: Row[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const isLeft = useRef(false);
  useLayoutEffect(() => {
    const tip = box.current!;
    const size = tip.offsetWidth;
    const [right, left] = [x + 12, x - 12 - size];
    // It changes sides only when it must, so it does not flip back and forth under the pointer.
    if (!isLeft.current && right + size > width && left >= 0) isLeft.current = true;
    else if (isLeft.current && left < 0 && right + size <= width) isLeft.current = false;
    const to = Math.max(0, Math.min(width - size, isLeft.current ? left : right));
    tip.style.transform = `translateX(${to}px)`;
    // Only later moves glide. The first place is taken at once.
    void tip.offsetWidth;
    tip.dataset.placed = '';
  });
  return (
    <div ref={box} className="part-chart-tip">
      <span>{title}</span>
      {rows.map((row) => (
        <div key={row.name}>
          <i style={{ background: row.mark }} />
          <span>{row.name}</span>
          <strong>{row.value}</strong>
          {since !== undefined && <em>{row.change}</em>}
        </div>
      ))}
      {since !== undefined && <span>Change from {since}</span>}
    </div>
  );
}

export type Behind = {
  /** A link to what is behind a point. */
  hrefOf?: ((at: number) => string | undefined) | undefined;
  /** A press on a point, to open what is behind it. */
  onOpen?: ((at: number) => void) | undefined;
};

/**
 * Reads the points of a plot: by pointer, by a press and slide of a finger, and by the arrow keys.
 * With `hrefOf` or `onOpen` every point is also a link or a button.
 */
export function ChartPlot({
  width,
  label,
  labels,
  rest,
  indexAt,
  spanOf,
  middleOf,
  rowsAt,
  since,
  hrefOf,
  onOpen,
  children,
}: Behind & {
  width: number;
  label: string;
  labels: string[];
  /** The point that shows when the keyboard arrives. */
  rest: number;
  indexAt: (x: number) => number;
  /** The left edge and the width of the area of a point. */
  spanOf: (at: number) => [number, number];
  middleOf: (at: number) => number;
  rowsAt: (at: number) => (Row & { said?: string | undefined })[];
  /** Whether the labels are points in time, so a change means something. */
  since: boolean;
  children: (at: number | undefined, props: object) => ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [picked, setAt] = useState<number>();
  const last = labels.length - 1;
  const at = picked === undefined ? undefined : Math.min(picked, last);
  const [stop, setStop] = useState(rest);
  const pressed = useRef<number>(undefined);
  const slid = useRef(false);
  const linked = Boolean(hrefOf || onOpen);
  const isShown = at !== undefined;
  // A finger leaves the reading behind. A press anywhere else puts it away.
  useEffect(() => {
    if (!isShown) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setAt(undefined);
    };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [isShown]);

  const read = (clientX: number) =>
    setAt(indexAt(clientX - root.current!.getBoundingClientRect().left));
  const rows = at === undefined ? [] : rowsAt(at);
  const before = since && at !== undefined && at > 0 ? labels[at - 1] : undefined;
  const nameOf = (index: number) =>
    `${labels[index]}: ${rowsAt(index)
      .map((row) => `${row.name} ${row.value}`)
      .join(', ')}`;

  return (
    <div
      ref={root}
      className="part-read"
      onPointerDown={(event) => {
        pressed.current = event.clientX;
        slid.current = false;
        read(event.clientX);
      }}
      onPointerMove={(event) => {
        if (pressed.current !== undefined && Math.abs(event.clientX - pressed.current) > 8) {
          slid.current = event.buttons > 0;
        }
        read(event.clientX);
      }}
      onPointerUp={() => (pressed.current = undefined)}
      onPointerCancel={() => setAt(undefined)}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch') setAt(undefined);
      }}
      onClickCapture={(event) => {
        // The end of a slide reads a value. It does not open it.
        if (!slid.current || !event.detail) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible') && picked === undefined) {
          setAt(linked ? stop : rest);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setAt(undefined);
      }}
      onKeyDown={(event) => {
        const next = pointAfter(event, at, last, linked ? stop : rest);
        setAt(next);
        if (!linked || next === undefined || next === at) return;
        setStop(next);
        root.current!.querySelector<HTMLElement>(`[data-at="${next}"]`)?.focus();
      }}
    >
      {children(
        at,
        linked
          ? { role: 'img', 'aria-label': label }
          : { role: 'img', 'aria-label': `${label} Arrow keys read each point.`, tabIndex: 0 },
      )}
      {linked &&
        labels.map((name, index) => {
          const href = hrefOf?.(index);
          const Point = href ? 'a' : 'button';
          const [left, size] = spanOf(index);
          return (
            <Point
              key={name}
              className="part-point"
              data-at={index}
              {...(href ? { href, draggable: false } : { type: 'button' as const })}
              aria-label={nameOf(index)}
              tabIndex={index === Math.min(stop, last) ? 0 : -1}
              style={{ left, width: size }}
              onFocus={() => {
                setStop(index);
                setAt(index);
              }}
              onClick={() => onOpen?.(index)}
            />
          );
        })}
      <span className="part-hidden" aria-live="polite">
        {at !== undefined &&
          `${labels[at]}: ${rows
            .map(
              (row) =>
                `${row.name} ${row.value}${before && row.said ? `, ${row.said} from ${before}` : ''}`,
            )
            .join(', ')}`}
      </span>
      {at !== undefined && (
        <ChartTip
          x={middleOf(at)}
          width={width}
          title={labels[at] ?? ''}
          since={before}
          rows={rows}
        />
      )}
    </div>
  );
}
