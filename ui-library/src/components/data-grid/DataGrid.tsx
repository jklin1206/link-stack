'use client';
import {
  memo,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { columnFigures } from '../../base/columnFigures';
import { Button, Icon } from '../../base/Controls';
import { DescriptionList } from '../description-list/DescriptionList';
import { drag } from '../../base/drag';
import { Drawer } from '../drawer/Drawer';
import type { FigureKind } from '../../base/figure';
import { format, missing } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import { useTasks } from '../../base/useTasks';
import './DataGrid.css';

export type GridValue = string | number | null | undefined;

export type GridColumn<Row> = {
  id: string;
  name: string;
  /** What is sorted and copied. `null`, `undefined` and "" show as a dash and come last. */
  value: (row: Row) => GridValue;
  /** What shows, when it is more than the value, such as a tag. It stays on one line. */
  cell?: (row: Row) => ReactNode;
  /** For numbers. The whole column then has the same decimals and lines up on the right. */
  kind?: FigureKind;
  currency?: string;
  /** In pixels, until the person changes it. */
  width?: number;
};

/** The first one sorts, the next ones settle what is equal. */
export type GridOrder = { id: string; down: boolean }[];

/** What the person changed. Keep it, so the grid is the same tomorrow. */
export type GridLayout = { widths: Record<string, number>; pinned: string[] };

export type DataGridProps<Row> = {
  /** The name of the grid for screen readers. */
  label: string;
  /** Keep `columns` and `rows` the same between renders. The grid sorts again when they change. */
  columns: GridColumn<Row>[];
  rows: Row[];
  idOf: (row: Row) => string;
  onOpen?: (id: string) => void;
  /** Set `onOrder` when the server sorts. The rows then stay as they come. */
  order?: GridOrder;
  onOrder?: (order: GridOrder) => void;
  layout?: GridLayout;
  onLayout?: (layout: GridLayout) => void;
  /** The most it takes, in pixels. A short list takes less. */
  height?: number;
  /** Lower rows, when the person asks for them. */
  dense?: boolean;
  empty?: ReactNode;
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

type Cell = { row: number; column: number };
type Range = { from: Cell; to: Cell };
type Placed<Row> = GridColumn<Row> & {
  size: number;
  /** The person wants it in view. */
  isPinned: boolean;
  /** How far from the left it stays, while there is room for it. */
  left: number | undefined;
  write: (row: Row) => string;
};

const widths = { least: 64, most: 640, usual: 140 };
const spare = 10;
const narrowRow = 64;
/** What pinned columns leave for the others. */
const leastRoom = 160;
const noLayout: GridLayout = { widths: {}, pinned: [] };
const waysOf = ({ kind }: { kind?: FigureKind }) =>
  kind ? (['Smallest first', 'Largest first'] as const) : (['A to Z', 'Z to A'] as const);
const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const isEmpty = (value: GridValue) =>
  value === null || value === undefined || value === '' || Number.isNaN(value);
/** A value with a tab, a line or a quote stays one cell in a spreadsheet. */
const quoted = (value: GridValue) => {
  const text = isEmpty(value) ? '' : String(value);
  return /[\t\n\r"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

function sortRows<Row>(rows: Row[], order: GridOrder, columns: GridColumn<Row>[]) {
  const keys = order.flatMap(({ id, down }) => {
    const column = columns.find((each) => each.id === id);
    return column ? [{ down, values: rows.map(column.value) }] : [];
  });
  if (!keys.length) return rows;
  const words = new Intl.Collator('en', { numeric: true });
  return rows
    .map((_, at) => at)
    .sort((a, b) => {
      for (const { down, values } of keys) {
        const [x, y] = [values[a], values[b]];
        if (isEmpty(x) || isEmpty(y)) {
          if (isEmpty(x) !== isEmpty(y)) return isEmpty(x) ? 1 : -1;
          continue;
        }
        const compared =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : words.compare(String(x), String(y));
        if (compared) return down ? -compared : compared;
      }
      return a - b;
    })
    .map((at) => rows[at]!);
}

type LineProps<Row> = {
  row: Row;
  id: string;
  at: number;
  height: number;
  columns: Placed<Row>[];
  gridId: string;
  /** The chosen columns of this row, and the one with the focus. */
  from: number;
  to: number;
  active: number;
  onOpen: ((id: string) => void) | undefined;
};

function LineOf<Row>({
  row,
  id,
  at,
  height,
  columns,
  gridId,
  from,
  to,
  active,
  onOpen,
}: LineProps<Row>) {
  return (
    <div
      role="row"
      aria-rowindex={at + 2}
      className="part-row"
      style={{ height, transform: `translateY(${at * height}px)` }}
    >
      {columns.map((column, index) => {
        const isKnown = !isEmpty(column.value(row));
        const shown = column.cell ? column.cell(row) : isKnown ? column.write(row) : undefined;
        const isChosen = index >= from && index <= to;
        return (
          <div
            key={column.id}
            role="gridcell"
            id={`${gridId}-${at}-${index}`}
            aria-colindex={index + 1}
            aria-selected={isChosen}
            data-row={at}
            data-column={index}
            data-number={column.kind && ''}
            data-pinned={column.left === undefined ? undefined : ''}
            data-active={index === active ? '' : undefined}
            style={{ left: column.left }}
          >
            {shown === undefined ? (
              <span className="part-unknown">
                <span aria-hidden="true">{missing}</span>
                <span className="part-hidden">No value</span>
              </span>
            ) : index === 0 && onOpen ? (
              <button type="button" className="part-open" tabIndex={-1} onClick={() => onOpen(id)}>
                {shown}
              </button>
            ) : (
              <span>{shown}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
const Line = memo(LineOf) as typeof LineOf;

export function DataGrid<Row>({
  label,
  columns,
  rows,
  idOf,
  onOpen,
  order: givenOrder,
  onOrder,
  layout: givenLayout,
  onLayout,
  height = 480,
  dense,
  empty = 'Nothing here yet.',
  loading,
  problem,
}: DataGridProps<Row>) {
  const gridId = useId();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const [ownOrder, setOwnOrder] = useState<GridOrder>([]);
  const order = givenOrder ?? ownOrder;
  const [ownLayout, setOwnLayout] = useState(noLayout);
  const layout = givenLayout ?? ownLayout;
  const [view, setView] = useState({ first: 0, last: 24, width: 0, isTouch: false });
  const [range, setRange] = useState<Range>();
  const [copied, setCopied] = useState<Range>();
  const [said, setSaid] = useState('');
  const [opened, setOpened] = useState<number>();
  const isNarrow = view.width > 0 && view.width < 520;
  const rowHeight = isNarrow ? narrowRow : !dense ? 48 : view.isTouch ? 44 : 36;

  const setOrder = (next: GridOrder) => {
    if (!givenOrder) setOwnOrder(next);
    onOrder?.(next);
    scroller.current?.scrollTo({ top: 0 });
    const words = next.map(({ id, down }) => {
      const name = columns.find((each) => each.id === id)?.name;
      return `${name}, ${down ? 'down' : 'up'}`;
    });
    setSaid(words.length ? `Sorted by ${words.join(', then ')}` : 'Not sorted');
  };
  const setLayout = (next: GridLayout) => {
    if (!givenLayout) setOwnLayout(next);
    onLayout?.(next);
  };

  const sorted = useMemo(
    () => (onOrder ? rows : sortRows(rows, order, columns)),
    [rows, order, columns, onOrder],
  );
  const writers = useMemo(
    () =>
      columns.map(({ value, kind, currency }) => {
        const write = kind && columnFigures(rows.map(value), kind, currency);
        return (row: Row) => (write ? write(value(row)) : String(value(row)));
      }),
    [rows, columns],
  );
  const placed = useMemo(() => {
    const sizeOf = ({ id, width = widths.usual }: GridColumn<Row>) =>
      Object.hasOwn(layout.widths, id) ? layout.widths[id]! : width;
    const all = columns.map((column, at) => ({
      ...column,
      size: sizeOf(column),
      write: writers[at]!,
      isPinned: at === 0 || layout.pinned.includes(column.id),
    }));
    let left = 0;
    return [
      ...all.filter((column) => column.isPinned),
      ...all.filter((column) => !column.isPinned),
    ].map((column): Placed<Row> => {
      const at = left;
      left += column.size;
      const isRoomy = !view.width || left <= view.width - leastRoom;
      return { ...column, left: column.isPinned && isRoomy ? at : undefined };
    });
  }, [columns, writers, layout, view.width]);
  const pinnedWidth = placed.reduce(
    (sum, each) => sum + (each.left === undefined ? 0 : each.size),
    0,
  );
  const total = sorted.length;

  // The places of the chosen cells mean nothing once the rows or the columns stand in another order.
  const shape = `${order.map(({ id, down }) => id + down).join()}|${placed.map(({ id }) => id).join()}`;
  const [chosenIn, setChosenIn] = useState({ rows, shape });
  if (chosenIn.rows !== rows || chosenIn.shape !== shape) {
    setChosenIn({ rows, shape });
    setRange(undefined);
    setOpened(undefined);
  }

  const measure = () => {
    const box = scroller.current;
    if (!box) return;
    const width = root.current!.clientWidth;
    const isTouch = matchMedia('(pointer: coarse)').matches;
    const first = Math.max(0, Math.floor(box.scrollTop / rowHeight) - spare);
    const last = Math.ceil((box.scrollTop + box.clientHeight) / rowHeight) + spare;
    setView((old) =>
      old.first === first && old.last === last && old.width === width && old.isTouch === isTouch
        ? old
        : { first, last, width, isTouch },
    );
    box.toggleAttribute('data-left', box.scrollLeft > 0);
    box.toggleAttribute('data-down', box.scrollTop > 0);
    root.current!.toggleAttribute(
      'data-right',
      box.scrollWidth - box.clientWidth - box.scrollLeft > 1,
    );
  };
  const measured = useRef(measure);
  const drawn = useRef({ rows, shape });
  useLayoutEffect(() => {
    drawn.current = { rows, shape };
    measured.current = measure;
    measure();
  });
  useLayoutEffect(() => {
    const sizes = new ResizeObserver(() => measured.current());
    sizes.observe(root.current!);
    return () => sizes.disconnect();
  }, []);

  const press = (id: string, adds: boolean) => {
    const now = order.find((each) => each.id === id);
    const next = !now ? { id, down: false } : now.down ? undefined : { id, down: true };
    if (!adds) return setOrder(next ? [next] : []);
    if (!now) return setOrder([...order, next!]);
    setOrder(order.flatMap((each) => (each.id !== id ? [each] : next ? [next] : [])));
  };
  const resize = (id: string, size: number) =>
    setLayout({
      ...layout,
      widths: { ...layout.widths, [id]: Math.round(clamp(size, widths.least, widths.most)) },
    });
  const fit = (column: Placed<Row>, index: number) => {
    const cells = root.current!.querySelectorAll(
      `[data-column="${index}"] > *, [data-head="${index}"] .part-heading > span`,
    );
    const words = document.createRange();
    const sizes = [...cells].map((cell) => {
      words.selectNodeContents(cell);
      return words.getBoundingClientRect().width + (cell.closest('[data-head]') ? 72 : 26);
    });
    resize(column.id, Math.max(...sizes));
  };
  const menuOf = (column: Placed<Row>, index: number): MenuEntry[] => {
    const now = order.find((each) => each.id === column.id);
    const [up, down] = waysOf(column);
    const sortOnly = (isDown: boolean) => () => setOrder([{ id: column.id, down: isDown }]);
    return [
      { label: up, checked: now?.down === false, onPress: sortOnly(false) },
      { label: down, checked: now?.down === true, onPress: sortOnly(true) },
      ...(order.length && !now
        ? [
            {
              label: 'Then sort by this',
              onPress: () => setOrder([...order, { id: column.id, down: false }]),
            },
          ]
        : []),
      'line',
      ...(column.id === columns[0]!.id
        ? []
        : [
            {
              label: 'Keep in view',
              checked: column.isPinned,
              onPress: () =>
                setLayout({
                  ...layout,
                  pinned: column.isPinned
                    ? layout.pinned.filter((id) => id !== column.id)
                    : [...layout.pinned, column.id],
                }),
            },
          ]),
      { label: 'Fit to its words', onPress: () => fit(column, index) },
      { label: 'Wider', onPress: () => resize(column.id, column.size + 48) },
      { label: 'Narrower', onPress: () => resize(column.id, column.size - 48) },
    ];
  };

  const box = range && {
    top: Math.min(range.from.row, range.to.row),
    bottom: Math.max(range.from.row, range.to.row),
    left: Math.min(range.from.column, range.to.column),
    right: Math.max(range.from.column, range.to.column),
  };
  const count = box ? (box.bottom - box.top + 1) * (box.right - box.left + 1) : 0;
  const cells = format.plural(count, { one: '# cell', other: '# cells' });

  const copy = () =>
    run('copy', async () => {
      if (!box) return;
      const own = placed.slice(box.left, box.right + 1);
      const text = sorted
        .slice(box.top, box.bottom + 1)
        .map((row) => own.map(({ value }) => quoted(value(row))).join('\t'))
        .join('\n');
      await navigator.clipboard.writeText(text);
      setCopied(range);
      setSaid(`Copied ${cells}`);
    });

  const revealColumn = (column: number) => {
    const area = scroller.current!;
    const at = placed[column];
    if (!at || at.left !== undefined) return;
    const left = placed.slice(0, column).reduce((sum, each) => sum + each.size, 0);
    const least = left + at.size - area.clientWidth;
    area.scrollLeft = Math.min(Math.max(area.scrollLeft, least), left - pinnedWidth);
  };
  const reveal = ({ row, column }: Cell) => {
    const area = scroller.current!;
    const top = row * rowHeight;
    const room = area.clientHeight - headHeight - rowHeight;
    area.scrollTop = clamp(area.scrollTop, top - room, top);
    revealColumn(column);
  };
  const headHeight = isNarrow ? 0 : 44;
  const go = (to: Cell, extends_: boolean) => {
    const next = {
      row: clamp(to.row, 0, total - 1),
      column: clamp(to.column, 0, placed.length - 1),
    };
    setRange((old) => ({ from: extends_ && old ? old.from : next, to: next }));
    reveal(next);
  };

  const keys = (event: KeyboardEvent) => {
    if (event.target !== scroller.current || !total || event.altKey) return;
    const { key, shiftKey } = event;
    const isFar = event.metaKey || event.ctrlKey;
    const last = { row: total - 1, column: placed.length - 1 };
    if (isFar && key.toLowerCase() === 'c') {
      event.preventDefault();
      return void copy();
    }
    if (isFar && key.toLowerCase() === 'a') {
      event.preventDefault();
      setRange({ from: { row: 0, column: 0 }, to: last });
      return setSaid(`All ${format.number(total)} rows chosen`);
    }
    if (key === 'Escape' && range && count > 1) {
      event.preventDefault();
      event.stopPropagation();
      return setRange({ from: range.to, to: range.to });
    }
    const { row, column } = range?.to ?? { row: 0, column: 0 };
    if (key === 'Enter' && range) {
      event.preventDefault();
      const control = document
        .getElementById(`${gridId}-${row}-${column}`)
        ?.querySelector<HTMLElement>('a, button:not(.part-open)');
      return control ? control.focus() : onOpen?.(idOf(sorted[row]!));
    }
    const page = Math.max(1, Math.floor(scroller.current!.clientHeight / rowHeight) - 2);
    const to = {
      ArrowUp: { row: isFar ? 0 : row - 1, column },
      ArrowDown: { row: isFar ? last.row : row + 1, column },
      ArrowLeft: { row, column: isFar ? 0 : column - 1 },
      ArrowRight: { row, column: isFar ? last.column : column + 1 },
      Home: { row: isFar ? 0 : row, column: 0 },
      End: { row: isFar ? last.row : row, column: last.column },
      PageUp: { row: row - page, column },
      PageDown: { row: row + page, column },
    }[key];
    if (!to) return;
    event.preventDefault();
    go(range ? to : { row: 0, column: 0 }, shiftKey);
  };

  const cellOf = (at: Element | null | undefined): Cell | undefined => {
    const cell = at?.closest<HTMLElement>('[data-row]');
    return cell && scroller.current?.contains(cell)
      ? { row: Number(cell.dataset.row), column: Number(cell.dataset.column) }
      : undefined;
  };
  /** The cell under the hand. Past the edge it is the nearest one that shows. */
  const cellAt = (x: number, y: number, least: number) => {
    const area = scroller.current;
    if (!area) return undefined;
    const edge = area.getBoundingClientRect();
    return document
      .elementsFromPoint(
        clamp(x, edge.left + least + 2, edge.left + area.clientWidth - 2),
        clamp(y, edge.top + headHeight + 2, edge.top + area.clientHeight - 2),
      )
      .map(cellOf)
      .find(Boolean);
  };
  /** Once the rows or the columns stand elsewhere, the first cell is another one. */
  const isSameGrid = () => drawn.current.rows === rows && drawn.current.shape === shape;
  const sweep = (event: PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const start = cellOf(target);
    if (event.button !== 0 || !start) return;
    if (target.closest('button, a, input')) return;
    const isTouch = event.pointerType === 'touch';
    const choose = () =>
      isSameGrid() &&
      setRange((old) => ({ from: event.shiftKey && old ? old.from : start, to: start }));
    if (!isTouch) choose();
    /** Pinned columns cover others, so those come out before a pinned one is chosen. */
    const covered = () =>
      placed[start.column]?.left === undefined && scroller.current?.scrollLeft ? pinnedWidth : 0;
    const follow = ({ x, y }: { x: number; y: number }) => {
      const to = isSameGrid() && cellAt(x, y, covered());
      if (to) setRange((old) => ({ from: old?.from ?? start, to }));
    };
    drag(event, {
      host: root.current!,
      scrollers: (point) => {
        const area = scroller.current;
        const edge = covered();
        if (area && edge && point.x < area.getBoundingClientRect().left + edge) {
          area.scrollLeft -= 12;
          follow(point);
        }
        return [area];
      },
      onStart: () => {
        document.documentElement.style.cursor = '';
        if (isTouch) choose();
      },
      onMove: follow,
      onDrop: () => {},
      onCancel: () => isSameGrid() && setRange({ from: start, to: start }),
      onTap: choose,
    });
  };
  const stretch = (column: Placed<Row>) => (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    const from = event.clientX;
    drag(event, {
      host: root.current!,
      onStart: () => {
        document.documentElement.style.cursor = 'col-resize';
      },
      onMove: ({ x }) => resize(column.id, column.size + x - from),
      onDrop: () => {},
      onCancel: () => resize(column.id, column.size),
    });
  };
  const headKeys = (column: Placed<Row>) => (event: KeyboardEvent<HTMLElement>) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    if (event.shiftKey) return resize(column.id, column.size + by * 16);
    const all = [...root.current!.querySelectorAll<HTMLElement>('[data-head] button')];
    const next = all[all.indexOf(event.currentTarget) + by];
    if (!next) return;
    next.focus({ preventScroll: true });
    const place = Number(next.closest('[data-head]')!.getAttribute('data-head'));
    revealColumn(place);
    if (placed[place]?.left !== undefined) return;
    // A column can be wider than the view, so its button may still be outside.
    const area = scroller.current!;
    const start = area.getBoundingClientRect().left;
    area.scrollLeft += Math.max(0, next.getBoundingClientRect().right - start - area.clientWidth);
    area.scrollLeft -= Math.max(0, start + pinnedWidth - next.getBoundingClientRect().left);
  };

  const first = Math.min(view.first, Math.max(0, total - 1));
  const shownRows = sorted.slice(first, view.last);
  const active = range?.to;
  const isActiveDrawn = active && active.row >= first && active.row < view.last;
  const isWaiting = Boolean(loading) && !total;
  const deciding = placed.filter((column, at) => at > 0 && column.kind).at(-1);
  const showsCopied = copied === range && range !== undefined;
  /** The first column names the row. */
  const nameOf = (row: Row) => (isEmpty(placed[0]!.value(row)) ? missing : placed[0]!.write(row));
  const lead = columns.find(({ id }) => id === order[0]?.id);
  const sortedBy =
    lead &&
    `${lead.name}, ${waysOf(lead)[order[0]!.down ? 1 : 0].replace(/^[SL]/, (at) => at.toLowerCase())}`;
  const openRow = (at: number) => (onOpen ? onOpen(idOf(sorted[at]!)) : setOpened(at));
  const openedRow = opened === undefined ? undefined : sorted[opened];
  const size = {
    height: Math.min(height, headHeight + total * rowHeight),
  };

  const narrowKeys = (event: KeyboardEvent<HTMLElement>) => {
    const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    const now = (event.target as HTMLElement).closest('[data-item]');
    if (!by || !now) return;
    event.preventDefault();
    const at = clamp(Number(now.getAttribute('data-item')) + by, 0, total - 1);
    reveal({ row: at, column: 0 });
    root.current!.querySelector<HTMLElement>(`[data-item="${at}"]`)?.focus();
  };

  const problemKey = 'retry';
  const note = problem ? (
    <div className="part-note" role="alert">
      <span>{failure(problemKey) ?? problem.text}</span>
      <Button
        quiet
        busy={isBusy(problemKey)}
        onClick={() => void run(problemKey, () => problem.onRetry())}
      >
        Try again
      </Button>
    </div>
  ) : (
    !total && !isWaiting && <div className="part-note">{empty}</div>
  );

  return (
    <div
      ref={root}
      className="part-panel part-data-grid"
      data-narrow={isNarrow ? '' : undefined}
      style={
        {
          '--part-columns': `${placed.map((column) => `${column.size}px`).join(' ')} minmax(0, 1fr)`,
          '--part-wide': `${placed.reduce((sum, column) => sum + column.size, 0)}px`,
        } as CSSProperties
      }
    >
      {isWaiting ? (
        <div className="part-ghosts" role="status" aria-label="Loading">
          {Array.from({ length: 6 }, (_, at) => (
            <span key={at} />
          ))}
        </div>
      ) : isNarrow && total > 0 ? (
        <>
          <div className="part-order">
            <Menu
              trigger={
                <Button quiet icon="sort">
                  {sortedBy ?? 'Sort'}
                </Button>
              }
              items={columns.map((column) => ({
                label: column.name,
                checked: order[0]?.id === column.id,
                onPress: () => press(column.id, false),
              }))}
            />
          </div>
          <div ref={scroller} className="part-scroll" style={size} onScroll={measure}>
            <ul
              aria-label={label}
              className="part-rows"
              style={{ height: total * rowHeight }}
              onKeyDown={narrowKeys}
            >
              {shownRows.map((row, index) => {
                const at = first + index;
                const facts = placed.slice(1).filter((column) => column !== deciding);
                const known = facts.filter(({ value }) => !isEmpty(value(row)));
                return (
                  <li
                    key={idOf(row)}
                    className="part-row"
                    aria-setsize={total}
                    aria-posinset={at + 1}
                    style={{ height: rowHeight, transform: `translateY(${at * rowHeight}px)` }}
                  >
                    <button type="button" data-item={at} onClick={() => openRow(at)}>
                      <strong>{nameOf(row)}</strong>
                      {deciding && <span className="part-deciding">{deciding.write(row)}</span>}
                      <span className="part-rest-of-row">
                        {known
                          .map((column) =>
                            column.kind ? `${column.name} ${column.write(row)}` : column.write(row),
                          )
                          .join(' · ')}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      ) : (
        total > 0 && (
          <div
            ref={scroller}
            className="part-scroll"
            role="grid"
            aria-label={label}
            aria-rowcount={total + 1}
            aria-colcount={placed.length}
            aria-multiselectable="true"
            aria-busy={loading || undefined}
            aria-activedescendant={
              isActiveDrawn ? `${gridId}-${active.row}-${active.column}` : undefined
            }
            tabIndex={0}
            style={size}
            onScroll={measure}
            onKeyDown={keys}
            onPointerDown={sweep}
            onFocus={({ target, currentTarget }) => {
              if (target !== currentTarget || range || !target.matches(':focus-visible')) return;
              const row = Math.ceil(currentTarget.scrollTop / rowHeight);
              setRange({ from: { row, column: 0 }, to: { row, column: 0 } });
            }}
          >
            <div role="rowgroup" className="part-heads">
              <div role="row" aria-rowindex={1} className="part-row">
                {placed.map((column, index) => {
                  const level = order.findIndex(({ id }) => id === column.id);
                  const now = order[level];
                  return (
                    <div
                      key={column.id}
                      role="columnheader"
                      aria-colindex={index + 1}
                      aria-sort={now && (now.down ? 'descending' : 'ascending')}
                      data-head={index}
                      data-number={column.kind && ''}
                      data-pinned={column.left === undefined ? undefined : ''}
                      style={{ left: column.left }}
                    >
                      <button
                        type="button"
                        className="part-heading"
                        tabIndex={index ? -1 : 0}
                        onClick={(event) => press(column.id, event.shiftKey)}
                        onKeyDown={headKeys(column)}
                      >
                        <span>{column.name}</span>
                        {now && <Icon name="down" />}
                        {now && order.length > 1 && (
                          <small aria-label={`Level ${level + 1}`}>{level + 1}</small>
                        )}
                      </button>
                      <Menu
                        align="end"
                        trigger={
                          <IconButton
                            icon="more"
                            label={`Options for ${column.name}`}
                            tabIndex={-1}
                            onKeyDown={headKeys(column)}
                          />
                        }
                        items={menuOf(column, index)}
                      />
                      <span
                        className="part-stretch"
                        aria-hidden="true"
                        onPointerDown={stretch(column)}
                        onDoubleClick={() => fit(column, index)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            <div role="rowgroup" className="part-rows" style={{ height: total * rowHeight }}>
              {shownRows.map((row, index) => {
                const at = first + index;
                const isInside = box && at >= box.top && at <= box.bottom;
                const id = idOf(row);
                return (
                  <Line
                    key={id}
                    row={row}
                    id={id}
                    at={at}
                    height={rowHeight}
                    columns={placed}
                    gridId={gridId}
                    from={isInside ? box.left : -1}
                    to={isInside ? box.right : -2}
                    active={active?.row === at ? active.column : -1}
                    onOpen={onOpen}
                  />
                );
              })}
            </div>
          </div>
        )
      )}
      {note}
      {total > 0 && (
        <div className="part-under">
          <span>{format.plural(total, { one: '# row', other: '# rows' })}</span>
          {!isNarrow && count > 0 && (
            <Button quiet icon={showsCopied ? 'check' : 'copy'} onClick={() => void copy()}>
              {showsCopied ? `Copied ${cells}` : `Copy ${cells}`}
            </Button>
          )}
        </div>
      )}
      {failure('copy') && (
        <p className="part-note part-problem" role="alert">
          The browser did not allow the copy.
        </p>
      )}
      <span className="part-hidden" role="status">
        {said}
      </span>
      {openedRow !== undefined && (
        <Drawer
          open
          side="bottom"
          title={nameOf(openedRow)}
          onOpenChange={(open) => !open && setOpened(undefined)}
        >
          <DescriptionList
            items={placed.slice(1).map((column) => ({
              name: column.name,
              value: isEmpty(column.value(openedRow)) ? undefined : column.write(openedRow),
            }))}
          />
        </Drawer>
      )}
    </div>
  );
}
