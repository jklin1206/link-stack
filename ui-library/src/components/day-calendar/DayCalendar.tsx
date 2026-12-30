'use client';
import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Tag, type Tone } from '../../base/Controls';
import { addDays, dateOf, dayOf, sayDay, sayDays, slideIn, type Day } from '../../base/dates';
import { drag, type DragPoint } from '../../base/drag';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Skeleton } from '../skeleton/Skeleton';
import { minutesOf, sayLength, sayTime, sayTimes, timeOf } from '../../base/times';
import { Failure, useTasks } from '../../base/useTasks';
import './DayCalendar.css';

/** The working spans of each weekday, 0 for Sunday, such as `{ 1: [["09:00", "17:00"]] }`. */
export type WorkingHours = Partial<Record<number, [string, string][]>>;

export type CalendarPerson = {
  id: string;
  name: string;
  src?: string;
  /** Which of the six chart colors. Without it, the place in the list. */
  tone?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Outside these the column is shaded. Leave it out when the person is always open. */
  hours?: WorkingHours;
};

export type CalendarEvent = {
  id: string;
  /** The id of the person. */
  person: string;
  day: Day;
  /** 24-hour time, such as "09:30". */
  start: string;
  minutes: number;
  /** Minutes of preparation before it, shown lighter as part of the block. */
  before?: number;
  /** Minutes of clean-up after it. */
  after?: number;
  title: string;
  /** The service or the place. */
  line?: string;
  /** A color for the service. Without it, the color of the person. */
  tone?: 1 | 2 | 3 | 4 | 5 | 6;
  status?: 'arrived' | 'done' | 'cancelled' | 'missed';
  /** It cannot be moved. */
  fixed?: boolean;
};

export type CalendarSlot = { person: string; day: Day; start: string; minutes: number };

export type TimeOff = {
  person: string;
  day: Day;
  /** Without both, the whole day. */
  from?: string;
  to?: string;
  label?: string;
};

export type CalendarView = 'day' | 'week' | 'list';

export type DayCalendarProps = {
  /** The name of the schedule for screen readers. */
  label: string;
  people: CalendarPerson[];
  events: CalendarEvent[];
  /** The day on screen, or a day of the week on screen. */
  day: Day;
  onDayChange?: (day: Day) => void;
  /** `day` shows a column for each person. `week` shows seven days of one person. */
  view?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** The person of the week view. */
  person?: string;
  onPersonChange?: (person: string) => void;
  /** The first and last hour of the grid. */
  from?: string;
  to?: string;
  timeOff?: TimeOff[];
  /** A press or a drag on empty time, or Enter on a column. */
  onAdd?: (slot: CalendarSlot) => void;
  /** Moves and length changes. With a promise the block moves first, and goes back if it fails. */
  onMove?: (id: string, to: CalendarSlot) => void | Promise<void>;
  /** Say why a move is not possible, and the block stays. */
  canMove?: (event: CalendarEvent, to: CalendarSlot) => string | undefined;
  onOpen?: (id: string) => void;
  /** The length of a new block from one press. */
  newMinutes?: number;
  /** For the line at the current time. It defaults to the clock. */
  now?: Date;
  loading?: boolean;
  problem?: string;
  onRetry?: () => void;
};

const snap = 15;
const hourPx = 64;
const px = (minutes: number) => (minutes / 60) * hourPx;
const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
/** "Fri 15" */
const weekdayOf = (day: Day) =>
  `${sayDay(day, { weekday: 'short', month: undefined, day: undefined, year: undefined })} ${dateOf(day).getDate()}`;
const keyOf = (person: string, day: Day) => `${person}|${day}`;
const slotOf = ({ person, day, start, minutes }: CalendarSlot) => ({ person, day, start, minutes });
const isSameSlot = (a: CalendarSlot, b: CalendarSlot) =>
  a.person === b.person && a.day === b.day && a.start === b.start && a.minutes === b.minutes;
const statuses: Record<NonNullable<CalendarEvent['status']>, { name: string; tone: Tone }> = {
  arrived: { name: 'Arrived', tone: 'busy' },
  done: { name: 'Done', tone: 'ok' },
  cancelled: { name: 'Cancelled', tone: 'plain' },
  missed: { name: 'Missed', tone: 'bad' },
};

/** The words for the time around a block. */
const sayAround = ({ before, after }: CalendarEvent) =>
  [before && `${sayLength(before)} preparation`, after && `${sayLength(after)} clean-up`].filter(
    Boolean,
  );

/** Blocks that overlap stand side by side. It says the lane of each, and how many lanes its group has. */
function lanes(events: CalendarEvent[]) {
  const places = new Map<string, { lane: number; of: number }>();
  let group: string[] = [];
  let ends: number[] = [];
  let groupEnd = 0;
  const close = () => {
    for (const id of group) places.get(id)!.of = ends.length;
    [group, ends] = [[], []];
  };
  const begins = (event: CalendarEvent) => minutesOf(event.start) - (event.before ?? 0);
  const sorted = [...events].sort((a, b) => begins(a) - begins(b) || b.minutes - a.minutes);
  for (const event of sorted) {
    const start = begins(event);
    if (start >= groupEnd) close();
    let lane = ends.findIndex((end) => end <= start);
    if (lane < 0) lane = ends.length;
    // A block is never drawn shorter than its one line.
    ends[lane] = minutesOf(event.start) + Math.max(event.minutes, 19) + (event.after ?? 0);
    groupEnd = Math.max(groupEnd, ends[lane]!);
    group.push(event.id);
    places.set(event.id, { lane, of: 1 });
  }
  close();
  return places;
}

const columnAt = (point: DragPoint) =>
  document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>('[data-col]');
const snapped = (minutes: number) => Math.round(minutes / snap) * snap;

/** The parts of the grid that are outside the working spans. */
function closed(spans: [string, string][] | undefined, first: number, last: number) {
  if (!spans) return [];
  const gaps: [number, number][] = [];
  let at = first;
  for (const [from, to] of [...spans].sort()) {
    const [start, end] = [minutesOf(from), minutesOf(to)];
    if (start > at) gaps.push([at, Math.min(start, last)]);
    at = Math.max(at, end);
  }
  if (at < last) gaps.push([at, last]);
  return gaps;
}

const useNow = (given: Date | undefined) => {
  const [now, setNow] = useState(() => new Date());
  useLayoutEffect(() => {
    if (given) return;
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, [given]);
  return given ?? now;
};

export function DayCalendar({
  label,
  people,
  events,
  day,
  onDayChange,
  view: givenView,
  onViewChange,
  person: givenPerson,
  onPersonChange,
  from = '08:00',
  to = '19:00',
  timeOff = [],
  onAdd,
  onMove,
  canMove,
  onOpen,
  newMinutes = 60,
  now: givenNow,
  loading,
  problem,
  onRetry,
}: DayCalendarProps) {
  const now = useNow(givenNow);
  const today = dayOf(now);
  const nowAt = now.getHours() * 60 + now.getMinutes();
  const [first, last] = [minutesOf(from), minutesOf(to)];
  const [ownView, setOwnView] = useState<CalendarView>(givenView ?? 'day');
  const view = givenView ?? ownView;
  const [ownPerson, setOwnPerson] = useState(givenPerson ?? people[0]?.id);
  const asked = givenPerson ?? ownPerson;
  const person = people.find(({ id }) => id === asked) ?? people[0];
  const monday = addDays(day, -((dateOf(day).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, at) => addDays(monday, at));
  const [weekDay, setWeekDay] = useState(day);
  const shownDay = week.includes(weekDay) ? weekDay : day;

  const { isBusy, run } = useTasks();
  /** Where a block was moved to, and where the app still had it then. */
  const [moves, setMoves] = useState<Record<string, { from: CalendarSlot; to: CalendarSlot }>>({});
  const forget = (ids: string[]) =>
    setMoves((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(id))));
  const latest = useRef(events);
  useLayoutEffect(() => {
    latest.current = events;
  });
  /** A block that is lifted or stretched, and where it would land. */
  const [draft, setDraft] = useState<CalendarSlot & { id: string; by: 'hand' | 'keys' | 'size' }>();
  const [adding, setAdding] = useState<CalendarSlot>();
  const [cursor, setCursor] = useState<{ key: string; at: number }>();
  const [hover, setHover] = useState<{ key: string; at: number }>();
  /** A drag that Escape ended must not open the block when the button is let go. */
  const gaveUp = useRef(false);
  const hintId = useId();
  const [bar, setBar] = useState<{ text: string; undo?: () => void; bad?: boolean }>();
  const [said, setSaid] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const drafted = useRef(draft);
  const focus = useRef<string>(undefined);

  const shown = events.map((event) => {
    const moved = moves[event.id];
    return moved && isSameSlot(slotOf(event), moved.from) ? { ...event, ...moved.to } : event;
  });
  // Once the app has its own word on a block, the move is forgotten.
  const stale = Object.keys(moves).filter((id) => {
    const event = events.find((each) => each.id === id);
    return !event || !isSameSlot(slotOf(event), moves[id]!.from);
  });
  if (stale.length) forget(stale);
  const columns =
    view === 'week'
      ? week.map((each) => ({ key: keyOf(person?.id ?? '', each), person: person!, day: each }))
      : people.map((each) => ({ key: keyOf(each.id, day), person: each, day }));
  const activeKey = keyOf(person?.id ?? '', view === 'week' ? shownDay : day);

  const nameOf = (id: string) => people.find((each) => each.id === id)?.name ?? '';
  const sayWhere = (slot: CalendarSlot) =>
    `${sayTime(slot.start)}, ${sayDay(slot.day, { weekday: 'long' }, today)}, ${nameOf(slot.person)}`;

  const refusal = (event: CalendarEvent, slot: CalendarSlot) => {
    const start = minutesOf(slot.start);
    const off = timeOff.find(
      (each) =>
        each.person === slot.person &&
        each.day === slot.day &&
        start < minutesOf(each.to ?? '24:00') &&
        start + slot.minutes > minutesOf(each.from ?? '00:00'),
    );
    if (off) return `${nameOf(slot.person)} is off then.`;
    return canMove?.(event, slot);
  };

  const commit = (event: CalendarEvent, slot: CalendarSlot, isUndo = false) => {
    const was = slotOf(event);
    if (isSameSlot(was, slot)) return;
    const why = isUndo ? undefined : refusal(event, slot);
    if (why) {
      setBar({ text: `${event.title} stays at ${sayTime(was.start)}. ${why}`, bad: true });
      return;
    }
    const held = latest.current.find(({ id }) => id === event.id) ?? event;
    setMoves((all) => ({ ...all, [event.id]: { from: slotOf(held), to: slot } }));
    setBar(undefined);
    const isLength = was.start === slot.start && was.person === slot.person && was.day === slot.day;
    void run(event.id, async () => {
      try {
        await onMove!(event.id, slot);
      } catch (error) {
        forget([event.id]);
        setBar({
          text: `${event.title} stays at ${sayTime(was.start)}. ${
            error instanceof Failure ? error.message : 'That did not work. Try again.'
          }`,
          bad: true,
        });
        if (!(error instanceof Failure)) reportError(error);
        return;
      }
      const text = isUndo
        ? `${event.title} is back at ${sayTime(slot.start)}.`
        : isLength
          ? `${event.title} now takes ${sayLength(slot.minutes)}.`
          : `${event.title} moved to ${sayWhere(slot)}.`;
      setBar({
        text,
        ...(!isUndo && {
          undo: () => {
            focus.current = event.id;
            commit({ ...event, ...slot }, was, true);
          },
        }),
      });
    });
  };

  const setDrafted = (next: typeof draft) => {
    drafted.current = next;
    setDraft(next);
  };

  const minuteAt = (column: Element, y: number) =>
    first + ((y - column.getBoundingClientRect().top) / hourPx) * 60;

  const lift = (event: CalendarEvent) => (press: React.PointerEvent<HTMLElement>) => {
    press.stopPropagation();
    gaveUp.current = false;
    if (!onMove || event.fixed || isBusy(event.id)) return;
    drag(press, {
      lift: press.currentTarget,
      host: root.current!,
      scrollers: () => [scroller.current],
      onStart: () => {
        setBar(undefined);
        setDrafted({ id: event.id, ...slotOf(event), by: 'hand' });
      },
      onMove: (point) => {
        const column = columnAt(point);
        if (!column || !root.current!.contains(column)) return;
        const [who, onDay] = column.dataset.col!.split('|') as [string, Day];
        const start = clamp(
          snapped(minuteAt(column, point.y - point.grabY)),
          first,
          last - event.minutes,
        );
        // The block in the hand reads the time it would get.
        const time = root.current!.querySelector('[data-ghost] > [data-time]');
        if (time) time.textContent = sayTimes(start, start + event.minutes);
        setDrafted({
          id: event.id,
          person: who,
          day: onDay,
          start: timeOf(start),
          minutes: event.minutes,
          by: 'hand',
        });
      },
      onDrop: (_point, land) => {
        const next = drafted.current;
        setDrafted(undefined);
        if (next) commit(event, slotOf(next));
        land(() => root.current?.querySelector(`[data-event="${CSS.escape(event.id)}"]`));
      },
      onCancel: () => {
        gaveUp.current = true;
        setDrafted(undefined);
        setSaid(`${event.title} stays at ${sayTime(event.start)}.`);
      },
    });
  };

  const stretch = (event: CalendarEvent) => (press: React.PointerEvent<HTMLElement>) => {
    press.stopPropagation();
    gaveUp.current = false;
    const block = press.currentTarget.parentElement!;
    const column = block.closest<HTMLElement>('[data-col]')!;
    drag(press, {
      host: root.current!,
      scrollers: () => [scroller.current],
      onMove: (point) => {
        const start = minutesOf(event.start);
        const end = clamp(snapped(minuteAt(column, point.y)), start + snap, last);
        setDrafted({ id: event.id, ...slotOf(event), minutes: end - start, by: 'size' });
      },
      onDrop: () => {
        const next = drafted.current;
        setDrafted(undefined);
        if (next) commit(event, slotOf(next));
      },
      onCancel: () => {
        gaveUp.current = true;
        setDrafted(undefined);
      },
    });
  };

  const add = (slot: CalendarSlot) => {
    setAdding(undefined);
    onAdd?.(slot);
  };
  const sweep = (key: string) => (press: React.PointerEvent<HTMLElement>) => {
    if (!onAdd || press.target !== press.currentTarget) return;
    setHover(undefined);
    const column = press.currentTarget;
    const [who, onDay] = key.split('|') as [string, Day];
    const origin = Math.floor(minuteAt(column, press.clientY) / snap) * snap;
    let slot: CalendarSlot | undefined;
    drag(press, {
      host: root.current!,
      scrollers: () => [scroller.current],
      onMove: (point) => {
        const at = clamp(snapped(minuteAt(column, point.y)), first, last);
        const start = Math.min(origin, at);
        const end = Math.max(at, origin + snap);
        slot = { person: who, day: onDay, start: timeOf(start), minutes: end - start };
        setAdding(slot);
      },
      onDrop: () => slot && add(slot),
      onCancel: () => setAdding(undefined),
      onTap: () => {
        const start = clamp(Math.floor(minuteAt(column, press.clientY) / 30) * 30, first, last);
        add({ person: who, day: onDay, start: timeOf(start), minutes: newMinutes });
      },
    });
  };

  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    const block = root.current?.querySelector<HTMLElement>(`[data-event="${CSS.escape(id)}"]`);
    block?.focus();
    block?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (!draft) focus.current = undefined;
  });

  const eventKeys = (event: CalendarEvent) => (press: React.KeyboardEvent) => {
    if (press.target !== press.currentTarget) return;
    const held = drafted.current?.id === event.id ? drafted.current : undefined;
    if (!held) {
      if (press.key === 'Enter') {
        press.preventDefault();
        onOpen?.(event.id);
      }
      if (press.key === ' ') {
        press.preventDefault();
        if (!onMove || event.fixed || isBusy(event.id)) return;
        focus.current = event.id;
        setBar(undefined);
        setDrafted({ id: event.id, ...slotOf(event), by: 'keys' });
        setSaid(
          `Lifted ${event.title} at ${sayWhere(event)}. Up and down change the time, left and right the column, Shift changes the length. Space drops it, Escape puts it back.`,
        );
      }
      return;
    }
    const start = minutesOf(held.start);
    let next: typeof held | undefined;
    const step = press.key === 'ArrowUp' ? -snap : press.key === 'ArrowDown' ? snap : 0;
    const side = press.key === 'ArrowLeft' ? -1 : press.key === 'ArrowRight' ? 1 : 0;
    if (step && press.shiftKey) {
      next = { ...held, minutes: clamp(held.minutes + step, snap, last - start) };
    } else if (step) {
      next = { ...held, start: timeOf(clamp(start + step, first, last - held.minutes)) };
    } else if (side) {
      const at = columns.findIndex(({ key }) => key === keyOf(held.person, held.day));
      const column = columns[at + side];
      next = column ? { ...held, person: column.person.id, day: column.day } : held;
      if (column) {
        if (view === 'week') setWeekDay(column.day);
        else setOwnPerson(column.person.id);
      }
    }
    if (next) {
      press.preventDefault();
      focus.current = event.id;
      setDrafted(next);
      const why = refusal(event, slotOf(next));
      setSaid(
        `${sayTimes(minutesOf(next.start), minutesOf(next.start) + next.minutes)}, ${sayWhere(next)}.${why ? ` ${why}` : ''}`,
      );
    } else if (press.key === ' ' || press.key === 'Enter') {
      press.preventDefault();
      focus.current = event.id;
      setDrafted(undefined);
      setSaid(`Dropped at ${sayWhere(held)}.`);
      commit(event, slotOf(held));
    } else if (press.key === 'Escape') {
      press.preventDefault();
      press.stopPropagation();
      focus.current = event.id;
      setDrafted(undefined);
      setSaid(`${event.title} is back at ${sayTime(event.start)}.`);
    }
  };

  const columnKeys = (key: string) => (press: React.KeyboardEvent<HTMLElement>) => {
    if (press.target !== press.currentTarget || !onAdd) return;
    const [who, onDay] = key.split('|') as [string, Day];
    const at = cursor?.key === key ? cursor.at : first + 60;
    if (press.key === 'ArrowUp' || press.key === 'ArrowDown') {
      press.preventDefault();
      const next = clamp(at + (press.key === 'ArrowUp' ? -30 : 30), first, last - 30);
      setCursor({ key, at: next });
      setSaid(sayTime(next));
      scroller.current?.scrollTo({ top: Math.max(0, px(next - first) - 160) });
    } else if (press.key === 'Enter' || press.key === ' ') {
      press.preventDefault();
      add({ person: who, day: onDay, start: timeOf(at), minutes: newMinutes });
    }
  };

  /** The pointer is over empty time: say that it can be pressed, and when it is. */
  const point = (key: string) => (move: React.PointerEvent<HTMLElement>) => {
    const isEmpty = move.target === move.currentTarget && move.pointerType !== 'touch';
    if (!onAdd || !isEmpty || move.buttons || draft) return setHover(undefined);
    const at = clamp(
      Math.floor(minuteAt(move.currentTarget, move.clientY) / 30) * 30,
      first,
      last - 30,
    );
    if (hover?.key !== key || hover.at !== at) setHover({ key, at });
  };
  /** The focus starts at a time that is in view. */
  const startCursor = (key: string) => (focused: React.FocusEvent<HTMLElement>) => {
    const column = focused.target;
    if (!onAdd || column !== focused.currentTarget || !column.matches(':focus-visible')) return;
    const box = scroller.current!;
    const top = first + (box.scrollTop / hourPx) * 60;
    const usual = first + 60;
    const isSeen = usual >= top && px(usual - top) < box.clientHeight - 80;
    setCursor({ key, at: clamp(isSeen ? usual : Math.ceil(top / 30) * 30 + 30, first, last - 30) });
  };

  /* The grid opens where the day is: at the first block, with the current time always in view. */
  const opensAt = () => {
    const starts = shown
      .filter((each) => columns.some(({ key }) => key === keyOf(each.person, each.day)))
      .map((each) => minutesOf(each.start) - (each.before ?? 0));
    const earliest = Math.min(...starts);
    const isNowShown = columns.some((column) => column.day === today) && nowAt > first;
    if (!isNowShown || nowAt >= last) return earliest;
    const room = (((scroller.current?.clientHeight ?? 0) - 56) / hourPx) * 60;
    return Math.max(Math.min(earliest, nowAt - 60), nowAt - Math.max(60, room - 60));
  };
  const openedOn = useRef('');
  useLayoutEffect(() => {
    const key = `${view}|${day}|${loading}`;
    if (openedOn.current === key) return;
    openedOn.current = key;
    const at = opensAt();
    if (scroller.current && Number.isFinite(at)) scroller.current.scrollTop = px(at - first) - 8;
  });

  const swipe = useRef<{ x: number; y: number }>(undefined);
  const turn = (by: number) => {
    const at = columns.findIndex(({ key }) => key === activeKey);
    const column = columns[at + by];
    if (!column) return;
    if (view === 'week') setWeekDay(column.day);
    else {
      setOwnPerson(column.person.id);
      onPersonChange?.(column.person.id);
    }
  };

  // The chip of the shown person or day comes into view in its row.
  const chipsFor = useRef('');
  useLayoutEffect(() => {
    const key = `${person?.id}|${shownDay}|${view}`;
    if (chipsFor.current === key) return;
    chipsFor.current = key;
    for (const row of root.current?.querySelectorAll<HTMLElement>('.part-picks') ?? []) {
      const chip = row.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!chip) continue;
      const [box, own] = [row.getBoundingClientRect(), chip.getBoundingClientRect()];
      if (own.left < box.left) row.scrollLeft -= box.left - own.left;
      else if (own.right > box.right) row.scrollLeft += own.right - box.right;
    }
  });

  // Another day or week comes in from its side.
  const wasDay = useRef(day);
  useLayoutEffect(() => {
    const was = wasDay.current;
    wasDay.current = day;
    if (was === day) return;
    const moving = root.current!.querySelectorAll('.part-col, .part-col-head, .part-list');
    slideIn(moving, day > was ? 1 : -1);
  });

  const showsNow = columns.some((column) => column.day === today) && nowAt > first && nowAt < last;
  const step = view === 'week' ? 7 : 1;
  const title =
    view === 'week' ? sayDays(week[0]!, week[6]!, today) : sayDay(day, { weekday: 'short' }, today);
  /** How many visits a column or a day holds. */
  const holds = (who: string | undefined, onDay: Day) => {
    const count = shown.filter(
      (each) =>
        keyOf(each.person, each.day) === keyOf(who ?? '', onDay) && each.status !== 'cancelled',
    ).length;
    return format.plural(count, { one: '# visit', other: '# visits', none: 'Free' });
  };
  const listed = shown
    .filter((each) => each.day === day)
    .sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
  const hours = Array.from({ length: Math.ceil((last - first) / 60) }, (_, at) => first + at * 60);

  const block = (event: CalendarEvent, place: { lane: number; of: number }) => {
    const start = minutesOf(event.start);
    const tone = event.tone ?? people.find(({ id }) => id === event.person)?.tone;
    const at = people.findIndex(({ id }) => id === event.person);
    const status = event.status && statuses[event.status];
    const isShort = event.minutes < 45;
    // A short block has one line: the name and the time beside each other.
    const size = !isShort ? undefined : event.minutes >= 30 && place.of === 1 ? 'small' : 'tiny';
    const isDrafted = draft?.id === event.id;
    const before = Math.min(event.before ?? 0, start - first);
    const after = Math.min(event.after ?? 0, last - start - event.minutes);
    const side = {
      left: `calc(${(place.lane / place.of) * 100}% + 2px)`,
      width: `calc(${100 / place.of}% - 4px)`,
    };
    const around = (kind: 'before' | 'after', top: number, minutes: number) =>
      minutes > 0 && (
        <span
          className="part-around"
          aria-hidden="true"
          data-kind={kind}
          data-tone={tone ?? (at % 6) + 1}
          style={{
            top: px(top - first),
            height: px(minutes) - (kind === 'after' ? 2 : 0),
            ...side,
          }}
        />
      );
    const button = (
      <div
        role="button"
        tabIndex={0}
        className="part-event"
        data-event={event.id}
        data-tone={tone ?? (at % 6) + 1}
        data-status={event.status}
        data-size={size}
        data-moving={isDrafted ? draft.by : undefined}
        data-movable={onMove && !event.fixed ? '' : undefined}
        data-before={before > 0 ? '' : undefined}
        data-after={after > 0 ? '' : undefined}
        aria-describedby={onMove && !event.fixed ? hintId : undefined}
        aria-busy={isBusy(event.id) || undefined}
        aria-label={[
          event.title,
          event.line,
          sayTimes(start, start + event.minutes),
          ...sayAround(event),
          nameOf(event.person),
          status?.name,
        ]
          .filter(Boolean)
          .join(', ')}
        style={{
          top: px(start - first),
          height: Math.max(20, px(event.minutes) - (after > 0 ? 0 : 2)),
          ...side,
        }}
        onPointerDown={lift(event)}
        onClick={() => !gaveUp.current && onOpen?.(event.id)}
        onKeyDown={eventKeys(event)}
        onBlur={(press) => {
          if (drafted.current?.by === 'keys' && press.relatedTarget) setDrafted(undefined);
        }}
      >
        <strong>
          {event.status === 'done' && <Icon name="check" />}
          {event.status === 'missed' && <Icon name="warning" />}
          {event.status === 'arrived' && <i />}
          <span>{event.title}</span>
        </strong>
        <span data-time>
          {size === 'tiny'
            ? sayTime(start).slice(0, -3)
            : size
              ? sayTime(start)
              : sayTimes(start, start + event.minutes)}
          {size !== 'tiny' && event.line && ` · ${event.line}`}
        </span>
        {onMove && !event.fixed && (
          <span className="part-grow" aria-hidden="true" onPointerDown={stretch(event)} />
        )}
      </div>
    );
    // Always the same shape, so a move does not make the block anew.
    return (
      <Fragment key={event.id}>
        {around('before', start - before, before)}
        {button}
        {around('after', start + event.minutes, after)}
      </Fragment>
    );
  };
  /** The lanes of each column. A column grows so that each lane stays readable. */
  const laid = columns.map((column) => {
    const own = shown.filter((each) => keyOf(each.person, each.day) === column.key);
    const places = lanes(own);
    const most = Math.max(1, ...[...places.values()].map(({ of }) => of));
    return { own, places, width: Math.max(columns.length === 7 ? 104 : 148, most * 88) };
  });

  return (
    <div
      ref={root}
      className="part-box part-day-calendar"
      role="group"
      aria-label={label}
      data-lifting={draft?.by}
    >
      <div className="part-bar">
        <strong aria-live="polite">{title}</strong>
        {onDayChange && (
          <div className="part-turn">
            <IconButton
              icon="left"
              label={view === 'week' ? 'Week before' : 'Day before'}
              onClick={() => onDayChange(addDays(day, -step))}
            />
            <Button quiet onClick={() => onDayChange(today)}>
              Today
            </Button>
            <IconButton
              icon="right"
              label={view === 'week' ? 'Next week' : 'Next day'}
              onClick={() => onDayChange(addDays(day, step))}
            />
          </div>
        )}
        <SegmentedControl
          label="View"
          options={[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'list', label: 'List' },
          ]}
          value={view}
          onChange={(next) => {
            setOwnView(next as CalendarView);
            onViewChange?.(next as CalendarView);
          }}
        />
      </div>

      {view !== 'list' && people.length > 1 && (
        <div className="part-picks" data-view={view} role="group" aria-label="Person">
          {people.map((each) => (
            <button
              key={each.id}
              type="button"
              aria-pressed={each.id === person?.id}
              onClick={() => {
                setOwnPerson(each.id);
                onPersonChange?.(each.id);
              }}
            >
              <Avatar size="small" name={each.name} {...(each.src && { src: each.src })} />
              {each.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}
      {view === 'week' && (
        <div className="part-picks" data-view="days" role="group" aria-label="Day">
          {week.map((each) => (
            <button
              key={each}
              type="button"
              aria-label={`${sayDay(each, { weekday: 'long', month: 'long' }, today)}, ${holds(person?.id, each).toLowerCase()}`}
              aria-pressed={each === shownDay}
              onClick={() => setWeekDay(each)}
            >
              <span>{weekdayOf(each).split(' ')[0]}</span> <span>{dateOf(each).getDate()}</span>
            </button>
          ))}
        </div>
      )}

      {problem ? (
        <EmptyState icon="warning" title={problem}>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </EmptyState>
      ) : loading ? (
        <Skeleton shape="rows" count={8} label="Loading the schedule" />
      ) : view === 'list' ? (
        listed.length ? (
          <ul className="part-list">
            {listed.map((event) => {
              const start = minutesOf(event.start);
              const status = event.status && statuses[event.status];
              const who = people.find(({ id }) => id === event.person);
              return (
                <li key={event.id} data-status={event.status}>
                  <button type="button" onClick={() => onOpen?.(event.id)}>
                    <span className="part-when">
                      <strong>{sayTime(start)}</strong>
                      <span>{sayLength(event.minutes)}</span>
                    </span>
                    <span className="part-what">
                      <strong>{event.title}</strong>
                      <span>{[event.line, who?.name].filter(Boolean).join(' · ')}</span>
                    </span>
                    {status && <Tag tone={status.tone}>{status.name}</Tag>}
                    {who && <Avatar name={who.name} {...(who.src && { src: who.src })} />}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon="calendar" title="Nothing booked" line="This day is free.">
            {onAdd && person && (
              <Button
                onClick={() => add({ person: person.id, day, start: from, minutes: newMinutes })}
              >
                Add a visit
              </Button>
            )}
          </EmptyState>
        )
      ) : (
        <div
          ref={scroller}
          className="part-grid-scroll part-scroll"
          // Before a block takes the press, so that a swipe can start on a booking too.
          onPointerDownCapture={(press) => {
            swipe.current =
              press.pointerType === 'touch' ? { x: press.clientX, y: press.clientY } : undefined;
          }}
          onPointerUp={(press) => {
            const began = swipe.current;
            swipe.current = undefined;
            if (!began || draft || adding) return;
            const [x, y] = [press.clientX - began.x, press.clientY - began.y];
            const narrow = (root.current?.offsetWidth ?? 600) < 600;
            if (narrow && Math.abs(x) > 56 && Math.abs(x) > Math.abs(y) * 2) turn(x < 0 ? 1 : -1);
          }}
        >
          <div
            className="part-grid"
            data-count={columns.length}
            style={
              {
                '--part-cols': `56px ${laid.map(({ width }) => `minmax(${width}px, 1fr)`).join(' ')}`,
              } as CSSProperties
            }
          >
            <span className="part-corner" />
            {columns.map((column, at) => {
              return (
                <div
                  key={column.key}
                  className="part-col-head"
                  style={{ '--part-at': at + 2 } as CSSProperties}
                  data-shown={column.key === activeKey ? '' : undefined}
                  data-today={view === 'week' && column.day === today ? '' : undefined}
                >
                  {view === 'week' ? (
                    <strong>{weekdayOf(column.day)}</strong>
                  ) : (
                    <>
                      <Avatar
                        size="small"
                        name={column.person.name}
                        {...(column.person.src && { src: column.person.src })}
                      />
                      <strong>{column.person.name}</strong>
                    </>
                  )}
                  <span>{holds(column.person.id, column.day)}</span>
                </div>
              );
            })}
            <div className="part-hours" style={{ height: px(last - first) }} aria-hidden="true">
              {hours.slice(1).map((hour) => (
                <span
                  key={hour}
                  style={{ top: px(hour - first) }}
                  data-under={showsNow && Math.abs(hour - nowAt) < 16 ? '' : undefined}
                >
                  {sayTime(hour).replace(':00', '')}
                </span>
              ))}
              {showsNow && (
                <strong style={{ top: px(nowAt - first) }}>{sayTime(nowAt).slice(0, -3)}</strong>
              )}
            </div>
            {columns.map((column, at) => {
              const { own, places } = laid[at]!;
              const off = timeOff.filter(
                (each) => each.person === column.person.id && each.day === column.day,
              );
              const landing =
                draft && keyOf(draft.person, draft.day) === column.key ? draft : undefined;
              const source = landing && shown.find((each) => each.id === landing.id);
              const isBad = landing && source && Boolean(refusal(source, slotOf(landing)));
              return (
                <div
                  key={column.key}
                  className="part-col"
                  data-col={column.key}
                  data-shown={column.key === activeKey ? '' : undefined}
                  style={{ height: px(last - first), '--part-at': at + 2 } as CSSProperties}
                  role="group"
                  // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard adds here.
                  tabIndex={onAdd ? 0 : undefined}
                  aria-label={`${column.person.name}, ${sayDay(column.day, { weekday: 'long', month: 'long' }, today)}, ${holds(column.person.id, column.day).toLowerCase()}${onAdd ? '. Arrows choose a time, Enter adds.' : ''}`}
                  onPointerDown={sweep(column.key)}
                  onPointerMove={point(column.key)}
                  onPointerLeave={() => setHover(undefined)}
                  onFocus={startCursor(column.key)}
                  onKeyDown={columnKeys(column.key)}
                  onBlur={() => setCursor(undefined)}
                >
                  {closed(
                    column.person.hours && (column.person.hours[dateOf(column.day).getDay()] ?? []),
                    first,
                    last,
                  ).map(([start, end]) => (
                    <span
                      key={start}
                      className="part-closed"
                      style={{ top: px(start - first), height: px(end - start) }}
                    />
                  ))}
                  {off.map((each) => {
                    const start = clamp(minutesOf(each.from ?? from), first, last);
                    const end = clamp(minutesOf(each.to ?? to), first, last);
                    return (
                      <span
                        key={each.from ?? 'day'}
                        className="part-off"
                        style={{ top: px(start - first), height: px(end - start) }}
                      >
                        {each.label ?? 'Time off'}
                      </span>
                    );
                  })}
                  {own.map((event) => block(event, places.get(event.id)!))}
                  {landing && (
                    <span
                      className="part-landing"
                      data-bad={isBad ? '' : undefined}
                      style={{
                        top: px(minutesOf(landing.start) - first),
                        height: px(landing.minutes) - 2,
                      }}
                    >
                      <strong>
                        {sayTimes(
                          minutesOf(landing.start),
                          minutesOf(landing.start) + landing.minutes,
                        )}
                      </strong>
                    </span>
                  )}
                  {adding && keyOf(adding.person, adding.day) === column.key && (
                    <span
                      className="part-landing"
                      style={{
                        top: px(minutesOf(adding.start) - first),
                        height: px(adding.minutes) - 2,
                      }}
                    >
                      <strong>
                        {sayTimes(
                          minutesOf(adding.start),
                          minutesOf(adding.start) + adding.minutes,
                        )}
                      </strong>
                    </span>
                  )}
                  {cursor?.key === column.key && (
                    <span
                      className="part-landing"
                      style={{ top: px(cursor.at - first), height: px(30) - 2 }}
                    >
                      <strong>Add at {sayTime(cursor.at)}</strong>
                    </span>
                  )}
                  {hover?.key === column.key &&
                    !adding &&
                    !draft &&
                    !off.some(
                      (each) =>
                        hover.at >= minutesOf(each.from ?? '00:00') &&
                        hover.at < minutesOf(each.to ?? '24:00'),
                    ) && (
                      <span
                        className="part-landing"
                        data-hint=""
                        style={{ top: px(hover.at - first), height: px(30) - 2 }}
                      >
                        <strong>Add at {sayTime(hover.at)}</strong>
                      </span>
                    )}
                  {column.day === today && nowAt > first && nowAt < last && (
                    <span className="part-now" style={{ top: px(nowAt - first) }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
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
          <IconButton icon="cross" label="Dismiss" onClick={() => setBar(undefined)} />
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
