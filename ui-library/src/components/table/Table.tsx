'use client';
import {
  Fragment,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Checkbox } from '../checkbox/Checkbox';
import { columnFigures } from '../../base/columnFigures';
import { Button, Icon } from '../../base/Controls';
import type { FigureKind } from '../../base/figure';
import { missing } from '../format/format';
import { Glide } from '../../base/Glide';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import { useEdges } from '../../base/useEdges';
import { useSteady } from './useSteady';
import { useTasks } from '../../base/useTasks';
import './Table.css';

export type TableColumn<Row> = {
  id: string;
  name: string;
  /** What shows in the cell. When it is `null`, `undefined` or empty, a dash says that nobody knows it. */
  cell: (row: Row) => ReactNode;
  /** Makes the column sortable. Rows without a value come last, both ways. */
  sort?: (row: Row) => string | number | null | undefined;
  /** Numbers line up on the right. */
  number?: boolean;
  /** With `kind`, `cell` gives the plain number, and the whole column has the same decimals. */
  kind?: FigureKind;
  currency?: string;
  /** Such as 120 or "30%". Loading rows then stand where the real ones will. */
  width?: number | string;
  /**
   * Its place when the table is narrow and rows take two lines. The first column is the name.
   * `end` stands beside it, for the value that decides: by default the last column of numbers.
   * `fact` is in the line under them.
   */
  narrow?: 'end' | 'fact';
  /** The value says what it is without the column's name. By default, all but numbers do. */
  plain?: boolean;
  /** Left out of a narrow row that can open, because what opens shows it. */
  extra?: boolean;
};

export type TableOrder = { id: string; down: boolean };

export type TableProps<Row> = {
  /** The name of the table for screen readers. */
  label: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  idOf: (row: Row) => string;
  /** How a row reads to a screen reader, such as its name. */
  nameOf: (row: Row) => string;
  onOpen?: (id: string) => void;
  /** Makes each row a real link, so a middle click and Cmd click work. `onOpen` then takes the plain press. */
  href?: (row: Row) => string;
  /** The row that is open beside the table. */
  current?: string | undefined;
  /** What people can do with one row, behind the dots at its end. */
  actions?: (row: Row) => MenuEntry[];
  /** Set `onOrder` when `rows` is one page of a longer list. The app then sorts the whole list. */
  order?: TableOrder | undefined;
  onOrder?: (order: TableOrder | undefined) => void;
  /** Columns that the person took away. */
  hidden?: string[];
  /** Lower rows, when the person asks for them. */
  dense?: boolean;
  /** The headings stay in view while the rows scroll. */
  tall?: boolean;
  /** The headings stay under the page's own scroll, this far from the top. A table too wide to fit scrolls as usual. */
  sticks?: boolean | number;
  /**
   * With both, each row has a checkbox. Shift and a press choose the rows between. Once the person
   * chooses, a press anywhere on a row chooses it, and Escape ends the choice.
   */
  chosen?: string[];
  onChoose?: (ids: string[]) => void;
  empty?: ReactNode;
  /** Why no row shows: what filters them, such as "State: Late", and how to end that. */
  filtered?: { by: string; onClear: () => void } | undefined;
  /** Without rows it shows their shape. With rows they stay, under a thin line that moves. */
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

const isEmpty = (value: unknown) => value === null || value === undefined || value === '';
const shownOf = (value: ReactNode) =>
  isEmpty(value) ? (
    <span className="part-unknown">
      <span aria-hidden="true">{missing}</span>
      <span className="part-hidden">No value</span>
    </span>
  ) : (
    value
  );
const dragStartsAt = 4;
/** A long address or code breaks before an @ or a dot, and after a slash. */
const breakable = (value: ReactNode) =>
  typeof value === 'string' && /\S{17}/.test(value)
    ? value.split(/(?=[@.])|(?<=[/_])/).map((part, at) => (
        // oxlint-disable-next-line react/no-array-index-key -- The pieces of one string never move.
        <Fragment key={at}>
          {at > 0 && <wbr />}
          {part}
        </Fragment>
      ))
    : value;
const ghosts = [120, 92, 136, 104];
/** What a column without a width keeps when the others have theirs. */
const unsizedLeast = 160;
const sized = (width: number | string | undefined) =>
  width === undefined
    ? {}
    : {
        'data-sized': '',
        style: {
          '--part-col': typeof width === 'number' ? `${width}px` : width,
        } as CSSProperties,
      };

export function Table<Row>({
  label,
  columns: all,
  rows,
  idOf,
  nameOf,
  onOpen,
  href,
  current,
  actions,
  order: given,
  onOrder,
  hidden,
  dense,
  tall,
  sticks,
  chosen,
  onChoose,
  empty = 'Nothing here yet.',
  filtered,
  loading,
  problem,
}: TableProps<Row>) {
  const [own, setOwn] = useState<TableOrder>();
  const order = onOrder ? given : own;
  const setOrder = onOrder ?? setOwn;
  const columns = all.filter((column) => !hidden?.includes(column.id));
  const last = useRef<{ id?: string; shift: boolean }>({ shift: false });
  const { isBusy, run } = useTasks();
  const by = onOrder ? undefined : all.find((column) => column.id === order?.id)?.sort;
  const sorted = by
    ? [...rows].sort((a, b) => {
        const [x, y] = [by(a), by(b)];
        if (isEmpty(x) || isEmpty(y)) return Number(isEmpty(x)) - Number(isEmpty(y));
        const compared =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), 'en', { numeric: true });
        return order?.down ? -compared : compared;
      })
    : rows;
  const ids = sorted.map(idOf);
  const [said, setSaid] = useState('');
  const refetches = useSteady(Boolean(loading) && rows.length > 0, { delay: 300, least: 500 });
  const pressedAt = useRef({ x: 0, y: 0 });
  const box = useEdges();
  const opens = Boolean(onOpen || href);
  /** True once the person chooses. What the app chose for them does not count. */
  const [picks, setPicks] = useState(false);
  const isChoosing = picks && Boolean(onChoose && chosen?.length);
  const named = columns.filter((column, at) => at > 0 && column.name);
  const staying = named.filter((column) => !column.extra && column.narrow !== 'fact');
  const decides =
    named.find((column) => column.narrow === 'end') ??
    [...staying].reverse().find((column) => column.number || column.kind) ??
    staying.at(-1);
  const placeOf = (column: TableColumn<Row>, at: number) => {
    if (at === 0) return 'name';
    if (column === decides || column.narrow === 'end' || !column.name) return 'end';
    return column.extra && opens && !column.narrow ? 'off' : 'fact';
  };
  const written = new Map(
    columns.flatMap((column) =>
      column.kind
        ? [[column.id, columnFigures(rows.map(column.cell), column.kind, column.currency)]]
        : [],
    ),
  );
  const valueOf = (column: TableColumn<Row>, row: Row) => {
    const value = column.cell(row);
    const write = written.get(column.id);
    return shownOf(write && !isEmpty(value) ? write(value) : breakable(value));
  };
  /** The column's name beside a value that does not say what it is, in a narrow row. */
  const labelOf = (column: TableColumn<Row>, at: number, row: Row) => {
    const place = placeOf(column, at);
    if (place === 'name' || !column.name) return undefined;
    const isPlain = column.plain ?? (place === 'end' || !(column.number || column.kind));
    return isPlain && !(place === 'fact' && isEmpty(column.cell(row))) ? undefined : column.name;
  };
  /** The whole row opens or is chosen, but not when the person marks text or uses something in it. */
  const openRow = (event: MouseEvent<HTMLElement>, id: string, row: Row) => {
    const { target, currentTarget, clientX, clientY } = event;
    const { x, y } = pressedAt.current;
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    if (target.closest('a, button, input, label, [role="menuitem"], .part-pick')) return;
    if (Math.hypot(clientX - x, clientY - y) > dragStartsAt) return;
    // A Shift press that chooses marks no text of its own, so older marked text does not matter.
    if (window.getSelection()?.toString() && !(isChoosing && event.shiftKey)) return;
    if (isChoosing) {
      last.current.shift = event.shiftKey;
      return choose(id);
    }
    if (!href) return onOpen?.(id);
    if (event.metaKey || event.ctrlKey || event.button === 1) {
      window.open(href(row), '_blank', 'noopener');
    } else currentTarget.querySelector<HTMLAnchorElement>('a.part-open')?.click();
  };
  const count = chosen?.filter((id) => ids.includes(id)).length ?? 0;
  const choose = (id: string) => {
    if (!chosen || !onChoose) return;
    setPicks(true);
    const from = last.current.shift ? ids.indexOf(last.current.id ?? '') : -1;
    const to = ids.indexOf(id);
    const range = from < 0 ? [id] : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
    last.current.id = id;
    const others = chosen.filter((other) => !range.includes(other));
    onChoose(chosen.includes(id) ? others : [...others, ...range]);
  };
  const isStale = Boolean(problem) && rows.length > 0;
  const isBare = rows.length === 0 && !loading;
  const note = problem ? (
    problem.text
  ) : !isBare ? undefined : filtered ? (
    <>
      Nothing fits {filtered.by}.
      <Button quiet onClick={filtered.onClear}>
        Clear filters
      </Button>
    </>
  ) : (
    empty
  );
  const message = note !== undefined && (
    <div className="part-note" role={problem ? 'alert' : undefined}>
      {note}
      {problem && (
        <Button quiet busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
          Try again
        </Button>
      )}
    </div>
  );
  // With a width for all columns but one, the widths hold, whatever the rows say.
  const unsized = columns.filter((column) => column.width === undefined).length;
  const isFixed = unsized <= 1 && unsized < columns.length;
  const widths = columns.map((column) => column.width);
  const least =
    isFixed && widths.every((width) => typeof width !== 'string')
      ? widths.reduce<number>((sum, width) => sum + ((width as number) ?? unsizedLeast), 0)
      : undefined;
  const hasHead = !isBare && (Boolean(chosen && onChoose) || columns.some((column) => column.sort));

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from anything inside.
    <div
      className="part-panel part-table"
      data-dense={dense ? '' : undefined}
      data-fixed={isFixed ? '' : undefined}
      data-tall={tall ? '' : undefined}
      data-sticks={sticks === undefined || sticks === false ? undefined : ''}
      data-choosing={isChoosing ? '' : undefined}
      {...(typeof sticks === 'number' && {
        style: { '--part-stick': `${sticks}px` } as CSSProperties,
      })}
      onKeyDown={(event) => {
        const { key, target, currentTarget, defaultPrevented } = event;
        // A record that is open beside the table closes first.
        if (key !== 'Escape' || defaultPrevented || current !== undefined) return;
        if (!chosen?.length || !onChoose) return;
        // A menu of a row lies elsewhere in the page, and closes itself.
        if (!currentTarget.contains(target as Node)) return;
        event.preventDefault();
        event.stopPropagation();
        onChoose([]);
      }}
    >
      {isStale && message}
      <div
        ref={box}
        className="part-scroll"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        <table
          {...(least && { style: { '--part-least': `${least}px` } as CSSProperties })}
          aria-busy={loading || undefined}
          data-stale={isStale ? '' : undefined}
          data-picks={chosen && onChoose ? '' : undefined}
          data-acts={actions ? '' : undefined}
        >
          <caption className="part-hidden">{label}</caption>
          <thead data-bare={hasHead ? undefined : ''}>
            <tr>
              {chosen && onChoose && (
                <th className="part-pick">
                  <Checkbox
                    hideLabel
                    label="Choose all"
                    checked={count === 0 ? false : count === ids.length ? true : 'some'}
                    onChange={() => {
                      const others = chosen.filter((id) => !ids.includes(id));
                      setPicks(true);
                      onChoose(count === ids.length ? others : [...others, ...ids]);
                    }}
                  />
                </th>
              )}
              {columns.map((column, at) => {
                const isBy = order?.id === column.id;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    {...sized(column.width)}
                    data-narrow={placeOf(column, at)}
                    data-pin={at === 0 ? '' : undefined}
                    data-number={column.number || column.kind ? '' : undefined}
                    data-sorts={column.sort ? '' : undefined}
                    aria-sort={isBy ? (order.down ? 'descending' : 'ascending') : undefined}
                  >
                    {column.sort ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next =
                            isBy && order.down ? undefined : { id: column.id, down: isBy };
                          setOrder(next);
                          setSaid(
                            next
                              ? `Sorted by ${column.name}, ${next.down ? 'descending' : 'ascending'}`
                              : 'Not sorted',
                          );
                        }}
                      >
                        {column.name}
                        <Icon name="down" />
                      </button>
                    ) : (
                      column.name
                    )}
                  </th>
                );
              })}
              {actions && (
                <th className="part-act">
                  <span className="part-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <Glide isBody order={ids}>
            {loading &&
              rows.length === 0 &&
              ghosts.map((width) => (
                <tr key={width}>
                  {chosen && onChoose && (
                    <td className="part-pick" aria-hidden="true">
                      <span className="part-ghost" />
                    </td>
                  )}
                  {columns.map((column, at) => (
                    <td
                      key={column.id}
                      {...sized(column.width)}
                      data-narrow={placeOf(column, at)}
                      data-pin={at === 0 ? '' : undefined}
                      data-number={column.number || column.kind ? '' : undefined}
                    >
                      {at === 0 && <span className="part-hidden">Loading</span>}
                      <span
                        className="part-ghost"
                        style={{ width: at === 0 ? width : column.number || column.kind ? 44 : 64 }}
                      />
                    </td>
                  ))}
                  {actions && <td className="part-act" aria-hidden="true" />}
                </tr>
              ))}
            {sorted.map((row) => {
              const id = idOf(row);
              const isChosen = chosen?.includes(id) ?? false;
              const isPressed = opens || isChoosing;
              return (
                <tr
                  key={id}
                  data-row={id}
                  data-opens={isPressed ? '' : undefined}
                  onPointerDown={({ clientX: x, clientY: y }) => {
                    pressedAt.current = { x, y };
                  }}
                  // A Shift press chooses rows, and marks no text. A middle press on a link row does not scroll.
                  onMouseDown={(event) => {
                    if ((isChoosing && event.shiftKey) || (href && event.button === 1)) {
                      event.preventDefault();
                    }
                  }}
                  {...(isPressed && { onClick: (event) => openRow(event, id, row) })}
                  {...(href && {
                    onAuxClick: (event) => event.button === 1 && openRow(event, id, row),
                  })}
                  data-chosen={isChosen ? '' : undefined}
                  aria-current={id === current || undefined}
                >
                  {chosen && onChoose && (
                    <td
                      className="part-pick"
                      onPointerDownCapture={(event) => {
                        last.current.shift = event.shiftKey;
                      }}
                      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
                      onKeyDownCapture={(event) => {
                        last.current.shift = event.shiftKey;
                      }}
                    >
                      <Checkbox
                        hideLabel
                        label={`Choose ${nameOf(row)}`}
                        checked={isChosen}
                        onChange={() => choose(id)}
                      />
                    </td>
                  )}
                  {columns.map((column, at) => (
                    <td
                      key={column.id}
                      {...sized(column.width)}
                      data-narrow={placeOf(column, at)}
                      data-label={labelOf(column, at, row)}
                      data-pin={at === 0 ? '' : undefined}
                      data-number={column.number || column.kind ? '' : undefined}
                    >
                      {at === 0 && href ? (
                        <a
                          className="part-open"
                          href={href(row)}
                          onClick={(event) => {
                            const { metaKey, ctrlKey, shiftKey, altKey } = event;
                            if (isChoosing) {
                              if (metaKey || ctrlKey || altKey) return;
                              event.preventDefault();
                              last.current.shift = shiftKey;
                              choose(id);
                            } else if (onOpen && !(metaKey || ctrlKey || shiftKey || altKey)) {
                              event.preventDefault();
                              onOpen(id);
                            }
                          }}
                        >
                          {valueOf(column, row)}
                        </a>
                      ) : at === 0 && onOpen && !isChoosing ? (
                        <button type="button" className="part-open" onClick={() => onOpen(id)}>
                          {valueOf(column, row)}
                        </button>
                      ) : (
                        valueOf(column, row)
                      )}
                    </td>
                  ))}
                  {actions && (
                    <td className="part-act">
                      <Menu
                        align="end"
                        trigger={<IconButton icon="more" label={`More for ${nameOf(row)}`} />}
                        items={actions(row)}
                      />
                    </td>
                  )}
                </tr>
              );
            })}
          </Glide>
        </table>
      </div>
      {refetches && <div className="part-wait" />}
      <span className="part-hidden" role="status">
        {said}
      </span>
      {!isStale && message}
    </div>
  );
}
