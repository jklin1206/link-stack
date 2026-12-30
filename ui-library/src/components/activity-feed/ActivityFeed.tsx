'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Tag } from '../../base/Controls';
import { Glide } from '../../base/Glide';
import { useTasks } from '../../base/useTasks';
import './ActivityFeed.css';

export type Activity = {
  id: string;
  who: string;
  agent?: boolean;
  /** What they did, after the name, such as "sent the order". */
  did: ReactNode;
  time: string;
  /** It was called off. */
  cancelled?: boolean;
  /** For something the agent did that can be taken back. */
  onUndo?: () => void | Promise<void>;
};

export type ActivityFeedProps = {
  days: { name: string; items: Activity[] }[];
  /** Which end of the list is the newest. It is said above the list. */
  order?: 'newest' | 'oldest';
  /**
   * For a feed that grows while people look at it: a new row comes in and the others make room.
   * New rows wait behind a button while the pointer or the keyboard is in the feed.
   */
  live?: boolean;
};

const afterTouchMs = 2000;

type Days = ActivityFeedProps['days'];
/** The days on screen, with the older rows of the new days in their places. */
function withOlder(kept: Days, days: Days, isOlder: (id: string) => boolean): Days {
  const held = kept.map((day) => ({ ...day, items: [...day.items] }));
  const passed: string[] = [];
  for (const day of days) {
    const above = [...passed].reverse();
    passed.push(...day.items.map(({ id }) => id));
    if (!day.items.some(({ id }) => isOlder(id))) continue;
    let same = held.find(({ name }) => name === day.name);
    if (!same) {
      same = { ...day, items: [] };
      const dayOf = (id: string) =>
        held.findIndex(({ items }) => items.some((row) => row.id === id));
      const next = above.map(dayOf).find((place) => place >= 0) ?? -1;
      held.splice(next + 1, 0, same);
    }
    for (const [row, item] of day.items.entries()) {
      if (!isOlder(item.id)) continue;
      const before = same.items.findIndex(({ id }) => id === day.items[row - 1]?.id);
      same.items.splice(before + 1, 0, item);
    }
  }
  return held;
}

export function ActivityFeed({ days, order = 'newest', live }: ActivityFeedProps) {
  const { isBusy, failure, run } = useTasks();
  const box = useRef<HTMLDivElement>(null);
  const lift = useRef(0);
  const [isOver, setOver] = useState(false);
  const [hasFocus, setFocus] = useState(false);
  const [kept, setKept] = useState(days);
  useEffect(() => {
    const feed = box.current;
    if (!hasFocus || !feed || feed.contains(document.activeElement)) return;
    setFocus(false);
    if (document.activeElement === document.body && !feed.querySelector('a[href], button'))
      feed.focus({ preventScroll: true });
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- New days can take the focused button away.
  }, [days, hasFocus]);
  useEffect(() => () => clearTimeout(lift.current), []);
  useEffect(() => {
    if (!isOver) return;
    // A browser sends no leave when the row under the pointer is taken away.
    const look = ({ pointerType, target }: PointerEvent) => {
      if (pointerType !== 'touch' && !box.current?.contains(target as Node)) setOver(false);
    };
    document.addEventListener('pointermove', look, true);
    return () => document.removeEventListener('pointermove', look, true);
  }, [isOver]);

  const now = new Map(days.flatMap((day) => day.items.map((item) => [item.id, item])));
  const old = new Set(kept.flatMap((day) => day.items.map((item) => item.id)));
  const waits = live && old.size > 0 && (isOver || hasFocus);
  const fromNewest = order === 'newest' ? [...now.keys()] : [...now.keys()].reverse();
  const newestKnown = fromNewest.findIndex((id) => old.has(id));
  const fresh = new Set(newestKnown < 0 ? fromNewest : fromNewest.slice(0, newestKnown));
  const newCount = waits ? fresh.size : 0;
  if (live && newCount === 0 && kept !== days) setKept(days);
  const shown = newCount
    ? withOlder(kept, days, (id) => !old.has(id) && !fresh.has(id)).map((day) => ({
        ...day,
        items: day.items.map((item): Activity => {
          const { onUndo: _, ...rest } = item;
          return now.get(item.id) ?? rest;
        }),
      }))
    : days;

  const lines = (items: Activity[]) =>
    items.map((item) => (
      <li
        key={item.id}
        data-row={live ? item.id : undefined}
        data-cancelled={item.cancelled ? '' : undefined}
      >
        <Avatar name={item.who} size="small" {...(item.agent && { agent: true })} />
        <p>
          <strong>{item.who}</strong> <span className="part-did">{item.did}</span>
          {item.cancelled && <Tag>Cancelled</Tag>}
          {failure(item.id) && (
            <span className="part-problem" role="alert">
              {failure(item.id)}
            </span>
          )}
        </p>
        {item.onUndo && (
          <Button quiet once busy={isBusy(item.id)} onClick={() => run(item.id, item.onUndo!)}>
            Undo
          </Button>
        )}
        <span className="part-time">{item.time}</span>
      </li>
    ));
  const said = shown.flatMap((day) => day.items).length > 1 && (
    <p className="part-activity-order">{order === 'newest' ? 'Newest' : 'Oldest'} first</p>
  );

  if (live) {
    return (
      <div
        ref={box}
        className="part-box part-activity"
        data-live=""
        role="log"
        aria-label="Activity"
        aria-relevant="additions"
        tabIndex={-1}
        onPointerEnter={() => {
          clearTimeout(lift.current);
          setOver(true);
        }}
        onPointerLeave={({ pointerType }) => {
          if (pointerType !== 'touch') return setOver(false);
          lift.current = window.setTimeout(() => setOver(false), afterTouchMs);
        }}
        onFocus={({ target }) =>
          setFocus(target !== box.current && target.matches(':focus-visible'))
        }
        onBlur={({ relatedTarget }) => !box.current?.contains(relatedTarget) && setFocus(false)}
      >
        {said}
        {newCount > 0 && (
          <Button
            quiet
            onClick={() => {
              setKept(days);
              setFocus(false);
              box.current?.focus({ preventScroll: true });
            }}
          >
            Show {newCount} new
          </Button>
        )}
        <Glide makesRoomFirst>
          {shown.flatMap((day) => [
            <li key={`day ${day.name}`} className="part-activity-day" data-row={`day ${day.name}`}>
              <h3>{day.name}</h3>
            </li>,
            ...lines(day.items),
          ])}
        </Glide>
      </div>
    );
  }
  return (
    <div className="part-box part-activity">
      {said}
      {days.map((day) => (
        <section key={day.name}>
          <h3>{day.name}</h3>
          <ul>{lines(day.items)}</ul>
        </section>
      ))}
    </div>
  );
}
