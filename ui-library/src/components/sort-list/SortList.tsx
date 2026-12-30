'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Problem } from '../../base/Controls';
import { glideRows, placesOf, skipsMotion } from '../../base/motion';
import { useTasks } from '../../base/useTasks';
import { Tooltip } from '../tooltip/Tooltip';
import './SortList.css';

export type SortListProps = {
  /** What is in order, for screen readers. */
  label: string;
  items: { id: string; label: string; line?: string; end?: ReactNode }[];
  /** Gets every id in the new order. With a promise, the list goes back if it fails. */
  onMove: (ids: string[]) => void | Promise<void>;
};

const put = (ids: string[], id: string, to: number) => {
  const rest = ids.filter((other) => other !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
};

const keyOf = (row: HTMLElement) => row.dataset.id!;
/** Past the ends of the list the row follows less and less. */
const soften = (over: number) => Math.sign(over) * 40 * (1 - 1 / (Math.abs(over) / 72 + 1));

/** The focus without its ring, because a hand is there. */
const takeHold = (handle: HTMLElement) => {
  handle.focus({ preventScroll: true });
  handle.dataset.hand = '';
};
/** The row settles from where the hand let it go. */
const settle = (row: HTMLElement | null | undefined) => {
  if (!row) return;
  const from = row.style.transform;
  row.style.transform = '';
  if (!from || skipsMotion()) return;
  row.animate([{ transform: from }, { transform: 'none' }], {
    id: 'part-glide',
    duration: 200,
    easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
  });
};

export function SortList({ label, items, onMove }: SortListProps) {
  const { failure, run } = useTasks({ forgets: true });
  const list = useRef<HTMLUListElement>(null);
  /** The order while a drag or a save runs, and after a save until the app's items change. */
  const [draft, setDraft] = useState<string[]>();
  const [savedFrom, setSavedFrom] = useState<string>();
  /** The newest order, also before React has drawn it. */
  const latest = useRef<string[]>(undefined);
  /** What the app last took, and the items it had then. */
  const sent = useRef<{ order: string; from: string }>(undefined);
  const [held, setHeld] = useState<string>();
  const [said, setSaid] = useState('');
  const focused = useRef<string>(undefined);
  /** A row that was let go settles once the rows stand in their last order. */
  const dropped = useRef<string>(undefined);
  /** Where the hand holds the row, from the top of the row. */
  const grip = useRef({ by: 0, y: 0, pointer: 0 });
  const before = useRef<Map<string, number>>(undefined);
  const rowsNow = () => [...(list.current?.querySelectorAll<HTMLElement>('li[data-id]') ?? [])];
  const carry = (row: HTMLElement) => {
    const box = list.current!.getBoundingClientRect();
    const place = box.top + row.offsetTop;
    const wantedTop = grip.current.y - grip.current.by;
    const [top, bottom] = [box.top, box.bottom - row.offsetHeight];
    const kept = Math.min(bottom, Math.max(top, wantedTop));
    row.style.transform = `translateY(${kept + soften(wantedTop - kept) - place}px)`;
  };
  const rowOf = (id: string) => rowsNow().find((row) => keyOf(row) === id);
  const move = (next: string[] | undefined) => {
    before.current = placesOf(rowsNow(), keyOf);
    latest.current = next;
    setDraft(next);
    setSavedFrom(undefined);
  };
  const saved = items.map(({ id }) => id);
  const given = saved.join('\n');
  // What the app gives after a save is the truth.
  if (savedFrom !== undefined && savedFrom !== given) {
    setDraft(undefined);
    setSavedFrom(undefined);
  }
  const ids =
    draft?.length === saved.length && draft.every((id) => saved.includes(id)) ? draft : saved;
  const nowGiven = useRef(given);
  useLayoutEffect(() => {
    nowGiven.current = given;
    if (!draft) latest.current = undefined;
  });

  useLayoutEffect(() => {
    if (!before.current) return;
    const row = held ? rowOf(held) : undefined;
    if (row) {
      carry(row);
      // A row that changed its place in the page lost the hand and the focus.
      const handle = row.querySelector('button')!;
      if (!handle.hasPointerCapture(grip.current.pointer)) {
        handle.setPointerCapture(grip.current.pointer);
        takeHold(handle);
      }
    }
    glideRows(rowsNow(), before.current, keyOf, { still: held ?? dropped.current });
    before.current = undefined;
  });

  useLayoutEffect(() => {
    if (held || !dropped.current) return;
    const row = rowOf(dropped.current);
    dropped.current = undefined;
    if (!row) return;
    carry(row);
    settle(row);
  });

  useLayoutEffect(() => {
    if (!focused.current) return;
    list.current
      ?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focused.current)}"] button`)
      ?.focus();
    focused.current = undefined;
  });

  /** The newest order that is not saved yet. One save runs at a time. */
  const wanted = useRef<string[]>(undefined);
  const isSaving = useRef(false);
  const send = useRef(onMove);
  useLayoutEffect(() => {
    send.current = onMove;
  });

  const save = (next: string[], id: string) => {
    const stands = sent.current?.from === given ? sent.current.order : given;
    if (!isSaving.current && next.join('\n') === stands) {
      return stands === given ? setDraft(undefined) : setSavedFrom(given);
    }
    const name = items.find((item) => item.id === id)?.label;
    setSaid(`${name} is now ${next.indexOf(id) + 1} of ${next.length}.`);
    wanted.current = next;
    if (isSaving.current) return;
    isSaving.current = true;
    void run('move', async () => {
      try {
        while (wanted.current) {
          const order = wanted.current;
          wanted.current = undefined;
          // oxlint-disable-next-line no-await-in-loop -- The order of the saves matters.
          await send.current(order);
          sent.current = { order: order.join('\n'), from: nowGiven.current };
        }
        setSavedFrom(nowGiven.current);
      } catch (error) {
        setDraft(undefined);
        throw error;
      } finally {
        wanted.current = undefined;
        isSaving.current = false;
      }
    });
  };

  return (
    <div className="part-panel part-sort">
      <ul ref={list} aria-label={label}>
        {ids.map((id, at) => {
          const item = items.find((each) => each.id === id);
          if (!item) return null;
          return (
            <li key={id} data-id={id} data-held={held === id ? '' : undefined}>
              <Tooltip text="Drag, or press the arrow keys">
                <button
                  type="button"
                  aria-label={`Move ${item.label}, ${at + 1} of ${ids.length}`}
                  onBlur={(event) => delete event.currentTarget.dataset.hand}
                  onKeyDown={(event) => {
                    delete event.currentTarget.dataset.hand;
                    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                    if (event.key === 'Escape' && held) {
                      settle(rowOf(id));
                      setHeld(undefined);
                      move(undefined);
                    }
                    if (!step || held) return;
                    event.preventDefault();
                    const to = at + step;
                    if (to < 0 || to >= ids.length) return;
                    focused.current = id;
                    const next = put(ids, id, to);
                    move(next);
                    save(next, id);
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    takeHold(event.currentTarget);
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const { top } = rowOf(id)!.getBoundingClientRect();
                    grip.current = {
                      by: event.clientY - top,
                      y: event.clientY,
                      pointer: event.pointerId,
                    };
                    setHeld(id);
                  }}
                  onPointerMove={(event) => {
                    if (held !== id) return;
                    grip.current.y = event.clientY;
                    const row = rowOf(id)!;
                    carry(row);
                    // The place in the layout, not on screen, so rows that glide do not swap back.
                    const listTop = list.current!.getBoundingClientRect().top;
                    const middle = event.clientY - grip.current.by + row.offsetHeight / 2 - listTop;
                    const to = rowsNow().filter((other) => {
                      if (other === row) return false;
                      const top = other.offsetTop;
                      return top + other.offsetHeight / 2 < middle;
                    }).length;
                    const now = latest.current ?? ids;
                    if (to !== now.indexOf(id)) move(put(now, id, to));
                  }}
                  onPointerUp={() => {
                    if (held !== id) return;
                    dropped.current = id;
                    setHeld(undefined);
                    save(latest.current ?? ids, id);
                  }}
                  onPointerCancel={() => {
                    settle(rowOf(id));
                    setHeld(undefined);
                    move(undefined);
                  }}
                >
                  <Icon name="grip" />
                </button>
              </Tooltip>
              <span>
                <strong>{item.label}</strong>
                {item.line && <span>{item.line}</span>}
              </span>
              {item.end}
            </li>
          );
        })}
      </ul>
      {failure('move') && <Problem>{failure('move')}</Problem>}
      <span className="part-hidden" role="status">
        {said}
      </span>
    </div>
  );
}
