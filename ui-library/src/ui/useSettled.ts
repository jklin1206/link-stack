import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { isRepeatPress } from './keyboard';

const settlesAfter = 400;

/**
 * Spread the result on a box around buttons. After `key` changes, they take no press for 400 ms, so
 * a press meant for what was there does not land on what came. They look as always. A repeated
 * press never counts. `asked` is the key the person moved to by themself, which needs no wait.
 */
export function useSettled(key: unknown, asked?: unknown) {
  const seen = useRef(key);
  const since = useRef(-Infinity);
  useLayoutEffect(() => {
    if (Object.is(seen.current, key)) return;
    // Nothing was there before the first one, so no press was meant for something else.
    const isFirst = !seen.current;
    seen.current = key;
    since.current = isFirst || Object.is(asked, key) ? -Infinity : performance.now();
  }, [key, asked]);
  const refuse = (event: MouseEvent) => {
    if (!(event.target as Element).closest('button, a')) return false;
    if (performance.now() - since.current >= settlesAfter && !isRepeatPress(event.detail)) {
      return false;
    }
    // Also on the way down, so the focus stays on the title.
    event.preventDefault();
    return true;
  };
  return {
    onMouseDownCapture: (event: MouseEvent) => void refuse(event),
    onClickCapture: (event: MouseEvent) => {
      if (refuse(event)) event.stopPropagation();
    },
  };
}

type Held<Item> = { item: Item; at: number; release: string };

/**
 * Keeps the open item in its list, at its place, after a change that would move or drop it, such as
 * a new owner or status. It lets go when the person opens another one, when `release` changes (a
 * search, a view), or after `drop`, which is for a final decision.
 */
export function useHeld<Item extends { id: string }>(
  items: Item[],
  current: string | undefined,
  release = '',
) {
  const [held, setHeld] = useState<Held<Item>>();
  const [dropped, setDropped] = useState<readonly string[]>([]);
  // What was dropped can be held again once the person has moved on.
  if (dropped.length && !dropped.includes(current ?? '')) setDropped([]);
  const found = items.find((each) => each.id === current);
  let list = items;
  const holds =
    held && held.item.id === current && held.release === release && !dropped.includes(held.item.id);
  if (holds) {
    list = items.filter((each) => each.id !== current);
    list.splice(held.at, 0, found ?? held.item);
  }
  const at = list.findIndex((each) => each.id === current);
  const item = list[at];
  if (item && (held?.item !== item || held.at !== at || held.release !== release)) {
    setHeld({ item, at, release });
  } else if (!item && held) setHeld(undefined);
  return {
    items: list,
    drop: (...ids: string[]) => setDropped((old) => [...old, ...ids]),
  };
}
