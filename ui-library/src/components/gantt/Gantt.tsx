'use client';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Button, Icon } from '../../base/Controls';
import {
  addDays,
  dateOf,
  dayOf,
  daysIn,
  sayDay,
  sayDays,
  useToday,
  type Day,
} from '../../base/dates';
import { drag } from '../../base/drag';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { move } from '../../base/motion';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Tooltip } from '../tooltip/Tooltip';
import { Failure, useTasks } from '../../base/useTasks';
import './Gantt.css';

export type GanttTask = {
  id: string;
  name: string;
  from: Day;
  /** The last day of work, so a task of one day has the same day twice. */
  to: Day;
  /** The share that is done, from 0 to 1. */
  done?: number;
  /** The ids of the tasks that must end first. */
  after?: string[];
  /** Tasks of one group stand together, under its name. */
  group?: string;
  /** Which of the six chart colors. */
  tone?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A day to reach, not work. It shows as a mark. */
  milestone?: boolean;
  /** It cannot be moved. */
  fixed?: boolean;
};

export type GanttDays = { from: Day; to: Day };
export type GanttScale = 'day' | 'week' | 'month';

export type GanttProps = {
  /** The name of the plan for screen readers. */
  label: string;
  tasks: GanttTask[];
  /** Moves and length changes. With a promise the bar moves first, and goes back if it fails. */
  onMove?: (id: string, to: GanttDays) => void | Promise<void>;
  /** Say why a move is not possible, and the bar stays. */
  canMove?: (task: GanttTask, to: GanttDays) => string | undefined;
  onOpen?: (id: string) => void;
  /** How much a step of the axis is. Leave it out, and the part keeps it. */
  scale?: GanttScale;
  onScale?: (scale: GanttScale) => void;
  /** It defaults to the clock. */
  today?: Day;
  empty?: ReactNode;
};

type Span = { start: Day; days: number };
type Move = {
  from: GanttDays;
  to: GanttDays;
  /** An earlier move that worked, and that the app does not show yet. */
  before: Move | undefined;
};
type Draft = GanttDays & {
  id: string;
  by: 'hand' | 'size' | 'keys';
  /** The days that the app gave when it was taken. */
  given: GanttDays;
  /** Where the bar is in the hand, in pixels, and the axis it was taken on. */
  held?: { left: number; width: number; span: Span };
};

const dayWidths: Record<GanttScale, number> = { day: 36, week: 14, month: 5 };
const scales = [
  { value: 'day', label: 'Days' },
  { value: 'week', label: 'Weeks' },
  { value: 'month', label: 'Months' },
];
const taskHeight = 48;
const groupHeight = 36;
const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
/** Days from one day to another. The same day is 0. */
const between = (from: Day, to: Day) => daysIn(from, to) - 1;
const isSame = (a: GanttDays, b: GanttDays) => a.from === b.from && a.to === b.to;
const daysOf = ({ from, to }: GanttDays): GanttDays => ({ from, to });
const say = ({ from, to }: GanttDays, today: Day) =>
  from === to ? sayDay(from, {}, today) : sayDays(from, to, today);
const shifted = (task: GanttDays, by: number): GanttDays => ({
  from: addDays(task.from, by),
  to: addDays(task.to, by),
});

/** The days that the axis covers: all tasks, whole weeks or months, and room at both ends. */
function spanOf(tasks: GanttDays[], scale: GanttScale, size: number, width: number): Span {
  const from = tasks.map((task) => task.from).sort()[0]!;
  const to = tasks
    .map((task) => task.to)
    .sort()
    .at(-1)!;
  const room = { day: 7, week: 14, month: 31 }[scale];
  const early = addDays(from, -room);
  const start =
    scale === 'month'
      ? `${early.slice(0, 7)}-01`
      : addDays(early, -((dateOf(early).getDay() + 6) % 7));
  return { start, days: Math.max(daysIn(start, to) + room, Math.ceil(width / size)) };
}

const inWords = (options: Intl.DateTimeFormatOptions) => (day: Date) =>
  day.toLocaleDateString('en-US', options);
const nextMonth = (day: Date) => new Date(day.getFullYear(), day.getMonth() + 1, 1);

type Mark = { at: number; days: number; text: string };
/** The two lines of the axis: months over days or weeks, or years over months. */
function marksOf({ start, days }: Span, scale: GanttScale) {
  const walk = (next: (day: Date) => Date, text: (day: Date) => string) => {
    const marks: Mark[] = [];
    for (let at = 0; at < days;) {
      const day = dateOf(addDays(start, at));
      const size = Math.min(days - at, between(dayOf(day), dayOf(next(day))));
      marks.push({ at, days: size, text: text(day) });
      at += size;
    }
    return marks;
  };
  if (scale === 'month') {
    return [
      walk((day) => new Date(day.getFullYear() + 1, 0, 1), inWords({ year: 'numeric' })),
      walk(nextMonth, inWords({ month: 'short' })),
    ] as const;
  }
  const step = scale === 'day' ? 1 : 7;
  return [
    walk(nextMonth, inWords({ month: 'long', year: 'numeric' })),
    walk(
      (day) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + step),
      inWords({ day: 'numeric' }),
    ),
  ] as const;
}

export function Gantt({
  label,
  tasks,
  onMove,
  canMove,
  onOpen,
  scale: givenScale,
  onScale,
  today: givenToday,
  empty,
}: GanttProps) {
  const now = useToday();
  const today = givenToday ?? now;
  const hintId = useId();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [ownScale, setOwnScale] = useState<GanttScale>('week');
  const scale = givenScale ?? ownScale;
  const { isBusy, run } = useTasks();
  /** Where a bar was moved to, and where the app still had it then. */
  const [moves, setMoves] = useState<Record<string, Move>>({});
  const forget = (ids: string[]) =>
    setMoves((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(id))));
  const [draft, setDraft] = useState<Draft>();
  const drafted = useRef(draft);
  /** What the app says now, for a hand or a promise that started earlier. */
  const latest = useRef({ tasks, onMove, canMove });
  useLayoutEffect(() => {
    latest.current = { tasks, onMove, canMove };
  });
  const [at, setAt] = useState<string>();
  const [bar, setBar] = useState<{ id: string; text: string; undo?: () => void; bad?: boolean }>();
  const [said, setSaid] = useState('');
  const focus = useRef<string>(undefined);
  /** A drag that Escape ended must not open the task when the button is let go. */
  const gaveUp = useRef(false);

  useLayoutEffect(() => {
    const sizes = new ResizeObserver(() => setWidth(root.current!.clientWidth));
    sizes.observe(root.current!);
    setWidth(root.current!.clientWidth);
    return () => sizes.disconnect();
  }, []);

  // Once the app has its own word on a task, the move is forgotten.
  const stale = Object.keys(moves).filter((id) => {
    const task = tasks.find((each) => each.id === id);
    return !task || !isSame(task, moves[id]!.from);
  });
  if (stale.length) forget(stale);
  const placed = tasks.map((task) => {
    const moved = moves[task.id];
    return moved && isSame(task, moved.from) ? { ...task, ...moved.to } : task;
  });

  const isNarrow = width > 0 && width < 600;
  const nameWidth = 240;
  const roomForDays = Math.max(0, width - nameWidth);
  const drawn = placed.map((task) =>
    draft?.id === task.id && draft.by === 'keys' ? { ...task, ...daysOf(draft) } : task,
  );
  const fitted = (): Span => {
    const from = drawn.map((task) => task.from).sort()[0]!;
    const to = drawn
      .map((task) => task.to)
      .sort()
      .at(-1)!;
    return { start: from, days: daysIn(from, to) };
  };
  const span: Span = !drawn.length
    ? { start: today, days: 1 }
    : (draft?.held?.span ??
      (isNarrow ? fitted() : spanOf(drawn, scale, dayWidths[scale], roomForDays)));
  const size = isNarrow ? Math.max(1, width) / span.days : dayWidths[scale];
  const xOf = (day: Day) => between(span.start, day) * size;

  const groups = [...new Set(drawn.map((task) => task.group))];
  const order = groups.flatMap((group) => drawn.filter((task) => task.group === group));
  const tops = new Map<string, number>();
  let bottom = 0;
  for (const group of groups) {
    if (group !== undefined) bottom += groupHeight;
    for (const task of order.filter((each) => each.group === group)) {
      tops.set(task.id, bottom);
      bottom += taskHeight;
    }
  }
  const nameOf = (id: string) => tasks.find((task) => task.id === id)?.name;
  const stop = order.some((task) => task.id === at) ? at : order[0]?.id;

  /** The tasks that must end first and do not. */
  const earlyFor = (task: GanttTask, days: GanttDays = task) =>
    placed.filter(
      (other) => other.id !== task.id && task.after?.includes(other.id) && days.from <= other.to,
    );
  const sayEarly = (task: GanttTask, days?: GanttDays) => {
    const names = earlyFor(task, days).map(({ name }) => name);
    if (!names.length) return undefined;
    return `Starts before ${format.list(names)} ${names.length === 1 ? 'ends' : 'end'}`;
  };

  const setDrafted = (next: Draft | undefined) => {
    drafted.current = next;
    setDraft(next);
  };
  const taskNow = (id: string) => latest.current.tasks.find((task) => task.id === id);
  const sayChanged = (task: GanttTask) =>
    setBar({
      id: task.id,
      text: `${task.name} changed meanwhile, so it was not moved.`,
      bad: true,
    });
  /** Says whether the move started. `task` has the days that show. */
  const commit = (task: GanttTask, to: GanttDays, isUndo = false) => {
    const was = daysOf(task);
    const held = taskNow(task.id);
    const save = latest.current.onMove;
    if (!held || !save || isSame(was, to)) return false;
    const why = latest.current.canMove?.(task, to);
    if (why) {
      setBar({ id: task.id, text: `${task.name} stays at ${say(was, today)}. ${why}`, bad: true });
      return false;
    }
    const from = daysOf(held);
    setMoves((all) => ({ ...all, [task.id]: { from, to, before: all[task.id] } }));
    setBar(undefined);
    /** The task, unless the app gave it other days since. */
    const own = () => {
      const given = taskNow(task.id);
      return given && (isSame(given, from) || isSame(given, to)) ? given : undefined;
    };
    void run(task.id, async () => {
      try {
        await save(task.id, to);
      } catch (error) {
        setMoves(({ [task.id]: mine, ...others }) => {
          const back = mine?.to === to ? mine.before : mine;
          return back ? { ...others, [task.id]: back } : others;
        });
        const last = own();
        setBar({
          id: task.id,
          text: `${task.name} ${last ? `stays at ${say(was, today)}` : 'was not moved'}. ${
            error instanceof Failure ? error.message : 'That did not work. Try again.'
          }`,
          bad: true,
        });
        if (!(error instanceof Failure)) reportError(error);
        return;
      }
      const moved = own();
      if (!moved) return;
      const early = sayEarly(moved, to);
      setBar({
        id: task.id,
        text: `${moved.name} ${isUndo ? 'is back at' : 'is now'} ${say(to, today)}.${
          early ? ` ${early}.` : ''
        }`,
        ...(!isUndo && {
          undo: () => {
            focus.current = task.id;
            const last = own();
            if (last && !last.fixed && latest.current.onMove) commit({ ...last, ...to }, was, true);
            else sayChanged(task);
          },
        }),
      });
    });
    return true;
  };

  const givenOf = (id: string) => daysOf(taskNow(id)!);
  /** The days of the app win: it can remove, lock or move a task that is held. */
  const drop = (task: GanttTask, held: Draft) => {
    setDrafted(undefined);
    const own = taskNow(task.id);
    if (!own) return false;
    if (own.fixed || !latest.current.onMove || !isSame(own, held.given)) {
      sayChanged(own);
      return false;
    }
    return commit({ ...own, ...daysOf(task) }, daysOf(held));
  };

  const barOf = (id: string) =>
    root.current?.querySelector<HTMLElement>(`[data-task="${CSS.escape(id)}"]`);
  const canChange = (task: GanttTask) =>
    onMove !== undefined && !task.fixed && !isBusy(task.id) && !isNarrow;

  const take =
    (task: GanttTask, part: 'move' | 'from' | 'to') => (press: PointerEvent<HTMLElement>) => {
      press.stopPropagation();
      gaveUp.current = false;
      if (!canChange(task)) return;
      const track = press.currentTarget.closest<HTMLElement>('.part-track')!;
      const start = { left: xOf(task.from), width: daysIn(task.from, task.to) * size };
      const grab = press.clientX - track.getBoundingClientRect().left;
      /** The axis grows while a bar is held at its end. */
      let { days } = span;
      const room = Math.ceil(160 / size);
      const end = start.left + start.width;
      const given = givenOf(task.id);
      drag(press, {
        host: root.current!,
        scrollers: () => [scroller.current],
        onStart: () => {
          setBar(undefined);
          if (part !== 'move') document.documentElement.style.cursor = 'ew-resize';
        },
        onMove: ({ x }) => {
          if (!track.isConnected) return;
          const by = x - track.getBoundingClientRect().left - grab;
          const left =
            part === 'move'
              ? Math.max(start.left + by, 0)
              : part === 'from'
                ? clamp(start.left + by, 0, end - size)
                : start.left;
          const right = part === 'to' ? Math.max(end + by, start.left + size) : end;
          const wide = part === 'move' ? start.width : right - left;
          days = Math.max(days, Math.ceil((left + wide) / size) + room);
          const first = Math.round((left - start.left) / size);
          const last = part === 'move' ? first : Math.round((right - end) / size);
          setDrafted({
            id: task.id,
            by: part === 'move' ? 'hand' : 'size',
            given,
            from: addDays(task.from, first),
            to: addDays(task.to, last),
            held: { left, width: wide, span: { ...span, days } },
          });
        },
        onDrop: () => {
          const next = drafted.current;
          if (!next || !root.current || !drop(task, next)) return;
          const by = next.held!.left - xOf(next.from);
          requestAnimationFrame(() => {
            const box = barOf(task.id);
            if (box && by) move(box, { x: by });
          });
        },
        onCancel: () => {
          gaveUp.current = true;
          setDrafted(undefined);
          setSaid(`${task.name} stays at ${say(task, today)}.`);
        },
      });
    };

  const keys = (task: GanttTask) => (press: KeyboardEvent) => {
    if (press.metaKey || press.ctrlKey || press.altKey) return;
    gaveUp.current = false;
    if (drafted.current && drafted.current.by !== 'keys') return press.preventDefault();
    const held = drafted.current?.id === task.id ? drafted.current : undefined;
    const by = press.key === 'ArrowRight' ? 1 : press.key === 'ArrowLeft' ? -1 : 0;
    const down = press.key === 'ArrowDown' ? 1 : press.key === 'ArrowUp' ? -1 : 0;
    if (!held) {
      if (press.key === ' ') {
        press.preventDefault();
        if (isBusy(task.id)) setSaid(`${task.name} is still being saved.`);
        if (!canChange(task)) return;
        focus.current = task.id;
        setBar(undefined);
        setDrafted({ id: task.id, by: 'keys', given: givenOf(task.id), ...daysOf(task) });
        setSaid(
          `Lifted ${task.name} at ${say(task, today)}. Left and right move it by a day, Shift changes the end. Space drops it, Escape puts it back.`,
        );
      } else if (down) {
        press.preventDefault();
        const next = order[order.findIndex(({ id }) => id === task.id) + down];
        if (!next) return;
        setAt(next.id);
        barOf(next.id)?.focus();
        barOf(next.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      return;
    }
    if (by) {
      press.preventDefault();
      const next =
        press.shiftKey && !task.milestone
          ? { from: held.from, to: addDays(held.to, Math.max(by, -between(held.from, held.to))) }
          : shifted(held, by);
      focus.current = task.id;
      setDrafted({ ...held, ...next });
      const early = sayEarly(task, next);
      setSaid(`${say(next, today)}.${early ? ` ${early}.` : ''}`);
    } else if (press.key === ' ' || press.key === 'Enter') {
      press.preventDefault();
      const own = placed.find((each) => each.id === task.id);
      if (own && drop(own, held)) setSaid(`Dropped at ${say(held, today)}.`);
    } else if (press.key === 'Escape') {
      press.preventDefault();
      press.stopPropagation();
      setDrafted(undefined);
      const own = placed.find((each) => each.id === task.id);
      if (own) setSaid(`${task.name} is back at ${say(own, today)}.`);
    }
  };
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = undefined;
    const box = barOf(id) ?? (stop ? barOf(stop) : undefined);
    box?.focus({ preventScroll: true });
    box?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  const todayAt = between(span.start, today);
  const showToday = (day: number) => {
    const box = scroller.current;
    if (box) box.scrollLeft = day * size - (box.clientWidth - nameWidth) / 4;
  };
  // It opens at today, or at the first task. After that the same days stay in view.
  const seen = useRef<{ start: Day; size: number }>(undefined);
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box || isNarrow || !width) return;
    const was = seen.current;
    seen.current = { start: span.start, size };
    if (!was) {
      const first = Math.min(...drawn.map((task) => between(span.start, task.from)));
      const isOn = todayAt >= first && todayAt < span.days;
      return isOn ? showToday(todayAt) : void (box.scrollLeft = (first - 1) * size);
    }
    if (was.size === size && was.start === span.start) return;
    const middle = was.size === size ? 0 : (box.clientWidth - nameWidth) / 2;
    const day = (box.scrollLeft + middle) / was.size - between(was.start, span.start);
    box.scrollLeft = day * size - middle;
  });

  if (!tasks.length) {
    return (
      <div ref={root} className="part-box part-gantt" role="group" aria-label={label}>
        {empty ?? (
          <EmptyState icon="calendar" title="No tasks yet" line="The plan shows here day by day." />
        )}
      </div>
    );
  }

  const [upper, lower] = isNarrow ? [[], []] : marksOf(span, scale);
  const showsToday = todayAt >= 0 && todayAt < span.days;
  /** Where a bar starts and ends, also while it is in the hand. */
  const edgesOf = (task: GanttTask) => {
    const held = draft?.id === task.id ? draft.held : undefined;
    const left = held?.left ?? xOf(task.from);
    const right = left + (held?.width ?? daysIn(task.from, task.to) * size);
    const inset = task.milestone ? size / 2 - 8 : 0;
    return { left: left + inset, right: right - inset };
  };
  const daysNow = (task: GanttTask) => (draft?.id === task.id ? draft : task);
  const links = isNarrow
    ? []
    : order.flatMap((task) =>
        (task.after ?? []).flatMap((id) => {
          const before = order.find((each) => each.id === id);
          if (!before || before === task) return [];
          const [x1, y1] = [edgesOf(before).right, tops.get(id)! + taskHeight / 2];
          const [x2, y2] = [
            edgesOf(task).left - (task.milestone ? 2 : 0),
            tops.get(task.id)! + taskHeight / 2,
          ];
          const middle = y1 + (y2 > y1 ? taskHeight : -taskHeight) / 2;
          return [
            {
              key: `${id} ${task.id}`,
              isEarly: daysNow(task).from <= daysNow(before).to,
              path:
                (x2 >= x1 + 16
                  ? `M${x1},${y1}H${x1 + 8}V${y2}H${x2}`
                  : `M${x1},${y1}H${x1 + 8}V${middle}H${x2 - 10}V${y2}H${x2}`) +
                `M${x2 - 4},${y2 - 4}L${x2},${y2}L${x2 - 4},${y2 + 4}`,
            },
          ];
        }),
      );

  const rowOf = (task: GanttTask) => {
    const held = draft?.id === task.id ? draft : undefined;
    const days = held ? daysOf(held) : task;
    const early = sayEarly(task, days);
    const waits = format.list((task.after ?? []).flatMap((id) => nameOf(id) ?? []));
    const left = held?.held?.left ?? xOf(task.from);
    const wide = held?.held?.width ?? daysIn(task.from, task.to) * size;
    const share = task.done === undefined ? undefined : format.percent(clamp(task.done, 0, 1));
    return (
      <li key={task.id}>
        <div className="part-name">
          <Tooltip text={task.name} whenCut>
            <strong>{task.name}</strong>
          </Tooltip>
          <span data-early={early ? '' : undefined}>
            {early ? (
              <>
                <Icon name="warning" />
                <Tooltip text={early} whenCut>
                  <span>{early}</span>
                </Tooltip>
              </>
            ) : (
              <>
                {say(days, today)}
                {isNarrow && waits && `, after ${waits}`}
              </>
            )}
          </span>
        </div>
        <div className="part-track">
          {held?.held && (
            <span
              className="part-landing"
              aria-hidden="true"
              style={{ left: xOf(held.from), width: daysIn(held.from, held.to) * size }}
            >
              <span>{say(held, today)}</span>
            </span>
          )}
          <button
            type="button"
            className="part-task"
            data-task={task.id}
            data-tone={task.tone ?? 1}
            data-milestone={task.milestone ? '' : undefined}
            data-moving={held?.by}
            data-movable={canChange(task) ? '' : undefined}
            tabIndex={task.id === stop ? 0 : -1}
            aria-busy={isBusy(task.id) || undefined}
            aria-describedby={canChange(task) ? hintId : undefined}
            aria-label={[
              task.name,
              say(days, today),
              share && `${share} done`,
              waits && `after ${waits}`,
              early,
            ]
              .filter(Boolean)
              .join(', ')}
            style={{ left, width: wide }}
            onFocus={() => setAt(task.id)}
            onPointerDown={take(task, 'move')}
            onClick={() => !gaveUp.current && !drafted.current?.held && onOpen?.(task.id)}
            onKeyDown={keys(task)}
            onBlur={() => drafted.current?.by === 'keys' && setDrafted(undefined)}
          >
            {share && !task.milestone && (
              <>
                <i style={{ width: `${clamp(task.done!, 0, 1) * 100}%` }} />
                {wide >= 56 && <span>{share}</span>}
              </>
            )}
            {canChange(task) && !task.milestone && (
              <>
                <span className="part-end" data-side="from" onPointerDown={take(task, 'from')} />
                <span className="part-end" data-side="to" onPointerDown={take(task, 'to')} />
              </>
            )}
          </button>
        </div>
      </li>
    );
  };

  return (
    <div
      ref={root}
      className="part-box part-gantt"
      role="group"
      aria-label={label}
      data-narrow={isNarrow ? '' : undefined}
      style={
        {
          '--part-day': `${size}px`,
          '--part-name': `${nameWidth}px`,
          '--part-days': `${span.days * size}px`,
          '--part-task': `${taskHeight}px`,
          '--part-group': `${groupHeight}px`,
        } as CSSProperties
      }
    >
      <div className="part-bar">
        {isNarrow ? (
          <span>{say({ from: span.start, to: addDays(span.start, span.days - 1) }, today)}</span>
        ) : (
          <>
            <SegmentedControl
              label="Scale"
              options={scales}
              value={scale}
              onChange={(next) => {
                if (!givenScale) setOwnScale(next as GanttScale);
                onScale?.(next as GanttScale);
              }}
            />
            {showsToday && (
              <Button quiet onClick={() => showToday(todayAt)}>
                Today
              </Button>
            )}
          </>
        )}
      </div>
      <div ref={scroller} className="part-scroll">
        <div className="part-plan-days" data-scale={scale}>
          {!isNarrow && (
            <div className="part-axis" aria-hidden="true">
              <i />
              {[upper, lower].map((marks, line) => (
                <div key={line === 0 ? 'upper' : 'lower'}>
                  {marks.map((mark) => (
                    <span
                      key={mark.at}
                      data-now={
                        line === 1 && todayAt >= mark.at && todayAt < mark.at + mark.days
                          ? ''
                          : undefined
                      }
                      style={{ left: mark.at * size, width: mark.days * size }}
                    >
                      <span>{mark.text}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
          {groups.map((group) => (
            <div key={group ?? ''} role="group" aria-label={group}>
              {group !== undefined && (
                <div className="part-group-name">
                  <strong>{group}</strong>
                </div>
              )}
              <ul>{order.filter((task) => task.group === group).map(rowOf)}</ul>
            </div>
          ))}
          {!isNarrow && (
            <svg className="part-links" aria-hidden="true" width={span.days * size} height={bottom}>
              {showsToday && (
                <path
                  className="part-today"
                  d={`M${(todayAt + 0.5) * size},0V${bottom}`}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {links.map((link) => (
                <path key={link.key} d={link.path} data-early={link.isEarly ? '' : undefined} />
              ))}
            </svg>
          )}
        </div>
      </div>
      {bar && (
        <div
          className="part-note"
          data-bad={bar.bad ? '' : undefined}
          role={bar.bad ? 'alert' : 'status'}
        >
          <span>{bar.text}</span>
          {bar.undo && (
            <Button quiet onClick={bar.undo}>
              Undo
            </Button>
          )}
          <IconButton
            icon="cross"
            label="Dismiss"
            onClick={() => {
              focus.current = bar.id;
              setBar(undefined);
            }}
          />
        </div>
      )}
      <span className="part-hidden" role="status">
        {said}
      </span>
      <span id={hintId} className="part-hidden">
        Space lifts it to move it with the arrow keys.
      </span>
    </div>
  );
}
