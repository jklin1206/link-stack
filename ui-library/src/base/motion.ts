import { skipsMotion } from './keyboard';

/* Timings adapted from the Skills of Batuhan Karasakal and Jakub Krehel (MIT). See credits.md. */
export { skipsMotion };
/** For things that change place. The same curve is `--part-glide` in `base.css`. */
export const glideEase = 'cubic-bezier(0.65, 0, 0.25, 1)';
export const glideMs = 280;
/** The named durations. The CSS of the parts keeps to the same numbers. Leaving is faster than entering. */
export const durations = {
  press: 150,
  release: 150,
  enter: 200,
  leave: 140,
  move: glideMs,
  swap: 140,
} as const;
export const curves = {
  enter: 'cubic-bezier(0.23, 1, 0.32, 1)',
  leave: 'cubic-bezier(0.4, 0, 1, 1)',
  move: glideEase,
} as const;
const id = 'part-glide';
const afterRoom = { delay: 160, duration: 130 };

type Offset = { x?: number; y?: number };
const shifted = ({ x = 0, y = 0 }: Offset) => `${x}px ${y}px`;

/** Fades a new thing in, from `from` pixels away. Nothing moves with reduced motion or after a key. */
export function enter(box: Element, from: Offset = {}) {
  if (skipsMotion()) return;
  return box.animate(
    [
      { opacity: 0, translate: shifted(from) },
      { opacity: 1, translate: '0 0' },
    ],
    { id, duration: durations.enter, easing: curves.enter },
  );
}

/** Fades a thing out towards `to`, and then calls `done`, at once when nothing moves. */
export function leave(box: Element, done: () => void, to: Offset = {}) {
  if (skipsMotion()) return done();
  box.animate(
    [
      { opacity: 1, translate: '0 0' },
      { opacity: 0, translate: shifted(to) },
    ],
    { duration: durations.leave, easing: curves.leave, fill: 'forwards' },
  ).onfinish = done;
}

/** Glides a thing from `from` pixels away to where it stands. A move on the way goes on from there. */
export function move(box: Element, from: Offset, duration: number = durations.move) {
  for (const each of box.getAnimations()) if (each.id === id) each.cancel();
  if (skipsMotion()) return;
  return box.animate([{ translate: shifted(from) }, { translate: '0 0' }], {
    id,
    duration,
    easing: curves.enter,
  });
}

/** New content in the same place, such as the next record. */
export function swap(box: Element) {
  if (skipsMotion()) return;
  return box.animate([{ opacity: 0 }, { opacity: 1 }], { id, duration: durations.swap });
}

/** Rows that have just loaded come into focus one after the other. They can be read from the first frame. */
export function settle(rows: Element[]) {
  if (skipsMotion()) return [];
  return rows.slice(0, 20).map((row, at) =>
    row.animate(
      [
        { opacity: 0.5, filter: 'blur(2px)', translate: '0 -4px' },
        { opacity: 1, filter: 'blur(0)', translate: '0 0' },
      ],
      {
        id,
        duration: durations.enter,
        delay: Math.min(at * 20, 80),
        easing: curves.enter,
        fill: 'backwards',
      },
    ),
  );
}

/** Where each row stands now, also in the middle of a move. */
export const placesOf = (rows: Iterable<HTMLElement>, keyOf: (row: HTMLElement) => string) => {
  const places = new Map<string, number>();
  for (const row of rows) places.set(keyOf(row), row.getBoundingClientRect().top);
  return places;
};

/**
 * Rows glide from where they were to where they are, so a new move starts from the place on screen.
 * New rows fade in. Rows that nobody sees do not move.
 */
export function glideRows(
  rows: HTMLElement[],
  before: Map<string, number>,
  keyOf: (row: HTMLElement) => string,
  {
    view,
    still,
    makesRoomFirst,
  }: {
    view?: Element | null;
    still?: string | undefined;
    makesRoomFirst?: boolean | undefined;
  } = {},
) {
  for (const row of rows) {
    for (const animation of row.getAnimations()) if (animation.id === id) animation.cancel();
  }
  if (skipsMotion()) return;
  const first = rows[0];
  const zoom = first ? first.getBoundingClientRect().height / first.offsetHeight || 1 : 1;
  const box = view?.getBoundingClientRect();
  const [top, bottom] = [
    Math.max(0, box?.top ?? 0),
    Math.min(innerHeight, box?.bottom ?? Infinity),
  ];
  const moves = rows.map((row) => ({ row, now: row.getBoundingClientRect() }));
  for (const { row, now } of moves) {
    const key = keyOf(row);
    if (key === still) continue;
    const was = before.get(key);
    const isSeen = now.top < bottom && now.bottom > top;
    const wasSeen = was !== undefined && was < bottom && was + now.height > top;
    if (!isSeen && !wasSeen) continue;
    const by = was === undefined ? 0 : (was - now.top) / zoom;
    if (!wasSeen) {
      const fade = was === undefined || by ? enter(row) : undefined;
      if (makesRoomFirst) fade?.effect!.updateTiming({ ...afterRoom, fill: 'backwards' });
    } else if (Math.abs(by) > 0.5) {
      row.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], {
        id,
        duration: glideMs,
        easing: glideEase,
      });
    }
  }
}

/** Shows a row that is gone for a moment more, while the others close the gap. */
export function fadeOut(row: HTMLElement, list: HTMLElement, top: number) {
  if (skipsMotion()) return;
  const box = list.getBoundingClientRect();
  const ghost = row.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.removeAttribute('data-row');
  ghost.removeAttribute('data-id');
  for (const each of ghost.querySelectorAll('[id]')) each.removeAttribute('id');
  Object.assign(ghost.style, {
    position: 'absolute',
    top: `${top - box.top + list.scrollTop - list.clientTop}px`,
    left: '0',
    width: '100%',
    pointerEvents: 'none',
  });
  const { position, display, gridTemplateColumns, columnGap } = getComputedStyle(list);
  if (position === 'static') list.style.position = 'relative';
  list.append(ghost);
  if (display === 'grid') {
    // Out of the flow a row has no subgrid, so it gets the columns as they are now.
    const [, ...rest] = gridTemplateColumns.split(' ').map((size) => parseFloat(size));
    const last = (rest.pop() ?? 0) - parseFloat(getComputedStyle(ghost).paddingRight);
    ghost.style.gridTemplateColumns = ['minmax(0, 1fr)', ...rest.map((size) => `${size}px`)]
      .concat(`${Math.max(0, last)}px`)
      .join(' ');
    ghost.style.columnGap = columnGap;
  }
  leave(ghost, () => ghost.remove());
}

let press: { x: number; y: number; at: number } | undefined;
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    ({ clientX, clientY, timeStamp }) => {
      press = { x: clientX, y: clientY, at: timeStamp };
    },
    true,
  );
}
const pressCountsForMs = 1000;
const driftsBy = 16;

/** A box that opens in the middle drifts in from the side of the press that opened it. */
export function driftFromPress(box: HTMLElement | null) {
  if (!box) return;
  const isFresh = press && performance.now() - press.at < pressCountsForMs;
  if (!press || !isFresh || skipsMotion()) return;
  const x = (press.x / innerWidth) * 2 - 1;
  const y = (press.y / innerHeight) * 2 - 1;
  const by = driftsBy / Math.max(1, Math.hypot(x, y));
  box.style.setProperty('--part-drift-x', `${x * by}px`);
  box.style.setProperty('--part-drift-y', `${y * by}px`);
}
