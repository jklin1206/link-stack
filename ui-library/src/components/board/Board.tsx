'use client';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Problem } from '../../base/Controls';
import { dateOf, daysIn, sayDay, useToday, type Day } from '../../base/dates';
import { Dialog } from '../dialog/Dialog';
import { drag, type DragPoint } from '../../base/drag';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import { move as glide, skipsMotion } from '../../base/motion';
import { RadioGroup } from '../radio-group/RadioGroup';
import { Skeleton } from '../skeleton/Skeleton';
import { TextArea } from '../text-area/TextArea';
import { useTasks } from '../../base/useTasks';
import { Tooltip } from '../tooltip/Tooltip';
import './Board.css';

export type BoardCard = {
  id: string;
  /** The id of its column. The order of the cards is the order in the column. */
  column: string;
  title: string;
  /** One line of facts, such as the company. */
  line?: string;
  /** A `Tag` when something is wrong or waits. */
  state?: ReactNode;
  /** Money. A column adds them up. */
  amount?: number;
  /** The person who has it: a name, or a name and a picture. */
  owner?: string | { name: string; src?: string };
  /** A late day turns red, and today says so. */
  due?: Day;
  /** How many days it has been in this column. */
  age?: number;
  /** Anything else under the facts, such as a progress bar. */
  extra?: ReactNode;
};

export type BoardColumn = {
  id: string;
  name: string;
  /** The most cards it should hold. Over it, the count turns red. */
  limit?: number;
};

/** A place to drop a card that is not a column, such as "Won" or "Lost". */
export type BoardTarget = {
  id: string;
  name: string;
  tone?: 'ok' | 'bad';
  /** Asks before the move is made. With `options` the person chooses one, else they type it. */
  ask?: { label: string; options?: string[] };
};

export type BoardProps = {
  /** The name of the board for screen readers. */
  label: string;
  /** Three to six stages, in order. */
  columns: BoardColumn[];
  cards: BoardCard[];
  /**
   * Runs after a drop, a move by keyboard and a choice in the menu of a card. `column` is a column or
   * a target. `index` is the place in the column. With a promise the card moves first, and goes back
   * if it fails.
   */
  onMove: (
    id: string,
    column: string,
    how: { index: number; reason?: string },
  ) => void | Promise<void>;
  onOpen?: (id: string) => void;
  /** Shows "Add" under each column. */
  onAdd?: (column: string) => void;
  targets?: BoardTarget[];
  currency?: string;
  /** From this many days in a column, the age shows as a warning. */
  staleAfter?: number;
  today?: Day;
  loading?: boolean;
  /** What went wrong while loading. */
  problem?: string;
  onRetry?: () => void;
  /** What an empty column says. */
  emptyText?: string;
};

type Place = { column: string; index: number };
/** `seen` is the cards as they were when a move was saved and the app had not yet moved the card. */
type Moved = Place & { seen?: BoardCard[] };
type Lift = Place & { id: string; by: 'hand' | 'keys' };

const nameOf = (owner: NonNullable<BoardCard['owner']>) =>
  typeof owner === 'string' ? owner : owner.name;

/** The cards with the moved ones in their new places. */
function arrange(cards: BoardCard[], moves: Record<string, Place>) {
  let next = cards;
  for (const [id, { column, index }] of Object.entries(moves)) {
    const card = next.find((each) => each.id === id);
    if (!card) continue;
    const rest = next.filter((each) => each !== card);
    const before = rest.filter((each) => each.column === column)[index];
    const at = before ? rest.indexOf(before) : rest.length;
    next = [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
  }
  return next;
}

function Facts({
  card,
  today,
  currency,
  staleAfter,
}: {
  card: BoardCard;
  today: Day;
  currency: string;
  staleAfter: number | undefined;
}) {
  const late = card.due && card.due < today ? daysIn(card.due, today) - 1 : 0;
  const isStale = staleAfter !== undefined && (card.age ?? 0) >= staleAfter;
  const has = card.amount !== undefined || card.owner || card.due || card.age !== undefined;
  if (!has) return null;
  return (
    <div className="part-facts">
      {card.amount !== undefined && <strong>{format.money(card.amount, currency)}</strong>}
      {card.due && (
        <span data-warn={late ? 'bad' : card.due === today ? 'you' : undefined}>
          {late
            ? format.plural(late, { one: '# day late', other: '# days late' })
            : card.due === today
              ? 'Due today'
              : sayDay(card.due, {
                  year:
                    dateOf(card.due).getFullYear() === dateOf(today).getFullYear()
                      ? undefined
                      : 'numeric',
                })}
        </span>
      )}
      {card.age !== undefined && (
        <Tooltip text="Days in this column">
          <span data-warn={isStale ? 'you' : undefined}>
            {card.age} d{isStale ? ' idle' : ''}
          </span>
        </Tooltip>
      )}
      {card.owner && (
        <span className="part-owner">
          <Avatar
            label
            size="small"
            name={nameOf(card.owner)}
            {...(typeof card.owner === 'object' && card.owner.src && { src: card.owner.src })}
          />
        </span>
      )}
    </div>
  );
}

export function Board({
  label,
  columns,
  cards,
  onMove,
  onOpen,
  onAdd,
  targets = [],
  currency = 'USD',
  staleAfter,
  today: given,
  loading,
  problem,
  onRetry,
  emptyText = 'Nothing here',
}: BoardProps) {
  const now = useToday();
  const today = given ?? now;
  const help = useId();
  const { isBusy, failure, run } = useTasks();
  const [moves, setMoves] = useState<Record<string, Moved>>({});
  const latest = useRef(cards);
  useLayoutEffect(() => {
    latest.current = cards;
  });
  const [lift, setLift] = useState<Lift>();
  const [target, setTarget] = useState<string>();
  const [asking, setAsking] = useState<{ id: string; target: BoardTarget }>();
  const [reason, setReason] = useState('');
  const [shown, setShown] = useState(columns[0]?.id);
  const [said, setSaid] = useState('');
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** The card that takes the focus after a move: on its box after keys, on its menu after the menu. */
  const focus = useRef<{ id: string; on: 'card' | 'menu' }>(undefined);
  const lifted = useRef<Lift>(undefined);
  const over = useRef<string>(undefined);

  const applied = Object.fromEntries(
    // A saved card stays in its new place until the app sends new cards, so it never jumps back.
    Object.entries(moves).filter(
      ([id, to]) => isBusy(id) || asking?.id === id || to.seen === cards,
    ),
  );
  const real = arrange(cards, applied);
  const view = lift ? arrange(real, { [lift.id]: lift }) : real;
  const active = columns.some(({ id }) => id === shown) ? shown : columns[0]?.id;
  const columnName = (id: string) =>
    [...columns, ...targets].find((each) => each.id === id)?.name ?? id;
  const placeOf = (id: string, among = real): Place => {
    const column = among.find((card) => card.id === id)!.column;
    const index = among
      .filter((card) => card.column === column)
      .findIndex((card) => card.id === id);
    return { column, index };
  };
  const countIn = (column: string, without?: string) =>
    real.filter((card) => card.column === column && card.id !== without).length;

  const commit = (card: BoardCard, to: Place, why?: string) => {
    // While it asks why, the card already stands in its new place.
    const from = placeOf(card.id, asking ? cards : real);
    if (from.column === to.column && from.index === to.index) return;
    setMoves((all) => ({ ...all, [card.id]: to }));
    let isSlow = false;
    const refused = (error: unknown): never => {
      // The reason shows on the card, so its column comes into view.
      setShown(from.column);
      setSaid(`${card.title} is back in ${columnName(from.column)}.`);
      throw error;
    };
    void run(
      card.id,
      () => {
        try {
          const how = { index: to.index, ...(why && { reason: why }) };
          const result = onMove(card.id, to.column, how);
          if (!(result instanceof Promise)) return result;
          isSlow = true;
          return result.catch(refused);
        } catch (error) {
          return refused(error);
        }
      },
      () => {
        if (isSlow) {
          const seen = latest.current;
          setMoves((all) => ({ ...all, [card.id]: { ...to, seen } }));
        }
        setSaid(
          from.column === to.column
            ? `${card.title} is now number ${to.index + 1} in ${columnName(to.column)}.`
            : `${card.title} is now in ${columnName(to.column)}.`,
        );
      },
    );
  };
  const move = (card: BoardCard, to: string, index = countIn(to, card.id)) => {
    focus.current = { id: card.id, on: 'menu' };
    const goal = targets.find(({ id }) => id === to);
    if (goal?.ask) {
      setReason(goal.ask.options?.[0] ?? '');
      setMoves((all) => ({ ...all, [card.id]: { column: to, index } }));
      setAsking({ id: card.id, target: goal });
      return;
    }
    commit(card, { column: to, index });
  };

  const movesOf = (card: BoardCard): MenuEntry[] => [
    {
      group: 'Move to',
      items: columns
        .filter(({ id }) => id !== card.column)
        .map((other) => ({ label: other.name, onPress: () => move(card, other.id) })),
    },
    ...(targets.length ? (['line'] as const) : []),
    ...targets.map((goal) => ({ label: goal.name, onPress: () => move(card, goal.id) })),
  ];

  const setLifted = (next: Lift | undefined) => {
    lifted.current = next;
    setLift(next);
  };

  /* Cards glide from where they were. */
  const places = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const root = board.current;
    if (!root) return;
    const next = new Map<string, { x: number; y: number }>();
    for (const card of root.querySelectorAll<HTMLElement>('li[data-id]')) {
      if (!card.offsetParent) continue;
      let [x, y] = [0, 0];
      for (
        let at: HTMLElement | null = card;
        at && at !== root;
        at = at.offsetParent as HTMLElement
      ) {
        x += at.offsetLeft;
        y += at.offsetTop;
        if (!root.contains(at.offsetParent)) break;
      }
      const id = card.dataset.id!;
      next.set(id, { x, y });
      const was = places.current.get(id);
      if (!was || (was.x === x && was.y === y) || skipsMotion()) continue;
      const [restX = 0, restY = 0] = getComputedStyle(card)
        .translate.split(' ')
        .map((value) => parseFloat(value) || 0);
      glide(card, { x: was.x + restX - x, y: was.y + restY - y }, 220);
    }
    places.current = next;
  });

  useLayoutEffect(() => {
    if (!focus.current || lift || asking) return;
    const { id, on } = focus.current;
    const card = board.current?.querySelector<HTMLElement>(
      `li[data-id="${CSS.escape(id)}"]:not([data-ghost])`,
    );
    if (!card?.offsetParent) return;
    const menu = [
      ...card.querySelectorAll<HTMLElement>('.part-head .part-icon-button, .part-move button'),
    ].find((each) => each.checkVisibility());
    // While the move is saved the menu is off, so the card holds the focus.
    (on === 'menu' && !menu?.matches(':disabled') ? menu : card)?.focus();
    focus.current = undefined;
  });
  useLayoutEffect(() => {
    if (lift?.by !== 'keys') return;
    const card = board.current?.querySelector<HTMLElement>(`li[data-id="${CSS.escape(lift.id)}"]`);
    card?.focus();
    card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [lift]);

  /** The column and the place under the hand. */
  const aim = (card: BoardCard, point: DragPoint) => {
    const root = board.current!;
    const under = document.elementFromPoint(point.x, point.y);
    const goal = under?.closest<HTMLElement>('[data-target]');
    if (goal && root.contains(goal)) {
      over.current = goal.dataset.target;
      setTarget(over.current);
      return;
    }
    over.current = undefined;
    setTarget(undefined);
    const tab = under?.closest<HTMLElement>('[data-tab]');
    if (tab && root.contains(tab)) {
      const column = tab.dataset.tab!;
      setShown(column);
      setLifted({ id: card.id, column, index: countIn(column, card.id), by: 'hand' });
      return;
    }
    const sections = [...root.querySelectorAll<HTMLElement>('section[data-column]')].filter(
      (each) => each.offsetParent,
    );
    const distance = (each: Element) => {
      const rect = each.getBoundingClientRect();
      return Math.max(rect.left - point.x, point.x - rect.right, 0);
    };
    const section = sections.sort((a, b) => distance(a) - distance(b))[0];
    if (!section) return;
    const column = section.dataset.column!;
    const others = [
      ...section.querySelectorAll<HTMLElement>('li[data-id]:not([data-ghost])'),
    ].filter((each) => each.dataset.id !== card.id);
    const list = section.querySelector('ul')!.getBoundingClientRect();
    const scroll = section.querySelector('ul')!.scrollTop;
    // The layout places, so that a card in the middle of a glide does not flicker the gap.
    const index = others.filter((each) => {
      const middle =
        list.top - scroll + each.offsetTop - each.parentElement!.offsetTop + each.offsetHeight / 2;
      return point.y > middle;
    }).length;
    const was = lifted.current;
    if (was?.column !== column || was.index !== index) {
      setLifted({ id: card.id, column, index, by: 'hand' });
    }
  };

  const press = (card: BoardCard) => (event: React.PointerEvent<HTMLLIElement>) => {
    if (isBusy(card.id) || lifted.current) return;
    if ((event.target as Element).closest('button:not(.part-open), a, input, textarea')) return;
    const root = board.current!;
    drag(event, {
      lift: event.currentTarget,
      host: root,
      scrollers: (point) => [
        strip.current,
        document.elementFromPoint(point.x, point.y)?.closest('section')?.querySelector('ul'),
        document.scrollingElement,
      ],
      onStart: () => setLifted({ id: card.id, ...placeOf(card.id), by: 'hand' }),
      onMove: (point) => aim(card, point),
      onDrop: (_point, land) => {
        const to = lifted.current;
        const goal = over.current;
        setLifted(undefined);
        setTarget(undefined);
        over.current = undefined;
        if (goal) move(card, goal);
        else if (to) {
          setShown(to.column);
          commit(card, to);
        }
        land(() =>
          goal
            ? null
            : root.querySelector(`li[data-id="${CSS.escape(card.id)}"]:not([data-ghost])`),
        );
      },
      onCancel: () => {
        setLifted(undefined);
        setTarget(undefined);
        over.current = undefined;
      },
    });
  };

  const say = (card: BoardCard, to: Place) =>
    setSaid(
      `${card.title}: ${columnName(to.column)}, place ${to.index + 1} of ${countIn(to.column, card.id) + 1}.`,
    );
  const keys = (card: BoardCard) => (event: React.KeyboardEvent<HTMLLIElement>) => {
    if (event.target !== event.currentTarget || isBusy(card.id)) return;
    const held = lifted.current?.id === card.id ? lifted.current : undefined;
    if (!held) {
      if (event.key === ' ') {
        event.preventDefault();
        setLifted({ id: card.id, ...placeOf(card.id), by: 'keys' });
        setSaid(`Lifted ${card.title}. Arrows move it, Space drops it, Escape puts it back.`);
      }
      if (event.key === 'Enter') onOpen?.(card.id);
      return;
    }
    const at = columns.findIndex(({ id }) => id === held.column);
    const room = countIn(held.column, card.id);
    let next: Place | undefined;
    if (event.key === 'ArrowUp') next = { ...held, index: Math.max(0, held.index - 1) };
    if (event.key === 'ArrowDown') next = { ...held, index: Math.min(room, held.index + 1) };
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const column = columns[at + (event.key === 'ArrowLeft' ? -1 : 1)]?.id;
      next = column ? { column, index: Math.min(held.index, countIn(column, card.id)) } : held;
    }
    if (next) {
      event.preventDefault();
      setShown(next.column);
      setLifted({ id: card.id, column: next.column, index: next.index, by: 'keys' });
      say(card, next);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      setLifted(undefined);
      focus.current = { id: card.id, on: 'card' };
      commit(card, { column: held.column, index: held.index });
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setLifted(undefined);
      setShown(placeOf(card.id).column);
      focus.current = { id: card.id, on: 'card' };
      setSaid(`${card.title} is back in its place.`);
    }
  };

  if (problem) {
    return (
      <div className="part-box part-board" data-state="problem">
        <EmptyState icon="warning" title={problem}>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </EmptyState>
      </div>
    );
  }

  const hasMoney = cards.some((card) => card.amount !== undefined);
  return (
    <div
      ref={board}
      className="part-box part-board"
      role="group"
      aria-label={label}
      aria-busy={loading || undefined}
      data-lifting={lift ? lift.by : undefined}
    >
      <EdgeStrip ownKeys className="part-board-tabs" role="group" aria-label="Column">
        {columns.map((column) => (
          <button
            key={column.id}
            type="button"
            data-tab={column.id}
            aria-pressed={column.id === active}
            onClick={() => setShown(column.id)}
          >
            {column.name}
            <span>{loading ? '' : view.filter((card) => card.column === column.id).length}</span>
          </button>
        ))}
      </EdgeStrip>
      <div className="part-board-columns part-scroll" ref={strip}>
        {columns.map((column) => {
          const own = view.filter((card) => card.column === column.id);
          const total = own.reduce((sum, card) => sum + (card.amount ?? 0), 0);
          const isOver = column.limit !== undefined && own.length > column.limit;
          return (
            <section
              key={column.id}
              data-column={column.id}
              data-shown={column.id === active ? '' : undefined}
              data-over={lift?.column === column.id && !target ? '' : undefined}
              aria-label={column.name}
            >
              <header>
                <h3>{column.name}</h3>
                {!loading && (
                  <span className="part-count" data-warn={isOver ? 'bad' : undefined}>
                    {own.length}
                    {column.limit !== undefined && ` of ${column.limit}`}
                    <span className="part-unit"> {own.length === 1 ? 'card' : 'cards'}</span>
                    {isOver && <span className="part-hidden">, over the limit</span>}
                  </span>
                )}
                {!loading && hasMoney && (
                  <span className="part-total">{format.money(total, currency)}</span>
                )}
              </header>
              {loading ? (
                <Skeleton shape="card" count={2} label={`Loading ${column.name}`} />
              ) : (
                <ul>
                  {own.map((card) => {
                    const isLifted = lift?.id === card.id;
                    return (
                      <li
                        key={card.id}
                        data-id={card.id}
                        data-gap={isLifted && lift.by === 'hand' ? '' : undefined}
                        data-held={isLifted && lift.by === 'keys' ? '' : undefined}
                        data-opens={onOpen ? '' : undefined}
                        aria-busy={isBusy(card.id) || undefined}
                        aria-describedby={help}
                        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard lifts the card.
                        tabIndex={0}
                        onPointerDown={press(card)}
                        onKeyDown={keys(card)}
                        onBlur={(event) => {
                          const held = lifted.current;
                          if (held?.id !== card.id || held.by !== 'keys') return;
                          // The card moved to another column, so its box was made anew.
                          const left = event.currentTarget;
                          if (event.relatedTarget && left.isConnected) setLifted(undefined);
                        }}
                        onClick={(event) => {
                          const pressed = event.target as Element;
                          // A choice in the card's menu bubbles here too, though the menu lies elsewhere.
                          if (!event.currentTarget.contains(pressed)) return;
                          if (pressed.closest('button, a, input')) return;
                          onOpen?.(card.id);
                        }}
                      >
                        <div className="part-head">
                          {onOpen ? (
                            <button
                              type="button"
                              className="part-open"
                              onClick={() => onOpen(card.id)}
                            >
                              {card.title}
                            </button>
                          ) : (
                            <strong>{card.title}</strong>
                          )}
                          <Menu
                            align="end"
                            trigger={
                              <IconButton
                                icon="more"
                                label={`Move ${card.title}`}
                                disabled={isBusy(card.id)}
                              />
                            }
                            items={movesOf(card)}
                          />
                        </div>
                        {card.line && <p>{card.line}</p>}
                        {card.state}
                        {card.extra}
                        <Facts {...{ card, today, currency, staleAfter }} />
                        {/* On a narrow board, where dragging is hard, the way to move has a word. */}
                        <div className="part-move">
                          <Menu
                            trigger={
                              <Button
                                quiet
                                aria-label={`Move ${card.title}`}
                                disabled={isBusy(card.id)}
                              >
                                Move
                              </Button>
                            }
                            items={movesOf(card)}
                          />
                        </div>
                        {failure(card.id) && <Problem>{failure(card.id)}</Problem>}
                      </li>
                    );
                  })}
                  {!own.length && <li className="part-none">{emptyText}</li>}
                </ul>
              )}
              {onAdd && !loading && (
                <button type="button" className="part-add" onClick={() => onAdd(column.id)}>
                  <Icon name="add" />
                  Add
                  <span className="part-hidden"> to {column.name}</span>
                </button>
              )}
            </section>
          );
        })}
      </div>
      {targets.length > 0 && (
        <div
          className="part-targets"
          data-shown={lift?.by === 'hand' ? '' : undefined}
          aria-hidden="true"
        >
          {targets.map((goal) => (
            <div
              key={goal.id}
              data-target={goal.id}
              data-tone={goal.tone}
              data-over={target === goal.id ? '' : undefined}
            >
              <Icon name={goal.tone === 'bad' ? 'cross' : 'check'} />
              {goal.name}
            </div>
          ))}
        </div>
      )}
      <span hidden id={help}>
        Press Space to lift and move this card.
      </span>
      <span className="part-hidden" role="status">
        {said}
      </span>
      {asking && (
        <Dialog
          open
          onOpenChange={(open) => !open && setAsking(undefined)}
          title={`Move to ${asking.target.name}`}
          line={cards.find((card) => card.id === asking.id)?.title ?? ''}
          action={{
            label: `Mark ${asking.target.name.toLowerCase()}`,
            disabled: !reason.trim(),
            onPress: () => {
              const card = cards.find((each) => each.id === asking.id);
              if (card) commit(card, { column: asking.target.id, index: 0 }, reason.trim());
            },
          }}
        >
          {asking.target.ask!.options ? (
            <RadioGroup
              label={asking.target.ask!.label}
              options={asking.target.ask!.options.map((each) => ({ value: each, label: each }))}
              value={reason}
              onChange={setReason}
            />
          ) : (
            <TextArea label={asking.target.ask!.label} value={reason} onChange={setReason} />
          )}
        </Dialog>
      )}
    </div>
  );
}
