import { useLayoutEffect, useRef, useState } from 'react';
import { skipsMotion } from './motion';
import { format as write } from '../components/format/format';

export type Series = {
  name: string;
  values: number[];
  /** 1 to 6. Keep the same color for the same thing in every chart. */
  /** `accent` is the client's color. `muted` is for what it is compared with. */
  color?: 1 | 2 | 3 | 4 | 5 | 6 | 'muted' | 'accent';
};

/** A chooser above the plot that changes what this one chart shows. */
export type Period = {
  value: string;
  /** Two to five short words. */
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

/** The share of each chart color that stays, the rest is ink, so every mark reaches 3:1 on a card. */
const strength = [100, 85, 80, 75, 80, 100];

/** One series alone takes the color of the client. */
export const colorOf = (series: Pick<Series, 'color'>, at: number, isAlone = false) => {
  if (series.color === 'muted') return 'var(--part-edge)';
  if (series.color === 'accent' || (isAlone && !series.color)) return 'var(--part-chart-solo)';
  const nth = series.color ?? (at % 6) + 1;
  const keep = strength[nth - 1]!;
  return keep === 100
    ? `var(--part-chart-${nth})`
    : `color-mix(in srgb, var(--part-chart-${nth}) ${keep}%, var(--part-ink))`;
};

/**
 * Stripes and dashes tell series apart for a person who asked for more contrast. For everyone else
 * the key, the reading and the table do, and marks stay plain.
 */
export const needsPattern = () =>
  typeof matchMedia !== 'undefined' &&
  matchMedia('(prefers-contrast: more), (forced-colors: active)').matches;
/** Used with `needsPattern`. */
export const dashOf = (at: number) => [undefined, '7 4', '2 4', '12 4 2 4'][at % 4];

/** Round steps from zero, or from below the lowest value, to just above the highest. */
export function ticksFor(values: number[], count = 4) {
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const span = high - low || 1;
  // Things that come whole get whole steps.
  const isWhole = values.every(Number.isInteger);
  const power = Math.floor(Math.log10(span));
  const choices = [-2, -1, 0, 1]
    .flatMap((by) => [1, 2, 2.5, 5].map((each) => each * 10 ** (power + by)))
    .filter((step) => !isWhole || Number.isInteger(step))
    .concat(isWhole && span < 2 ? [1] : [])
    .map((step) => {
      const first = Math.floor(low / step + 1e-9);
      const last = Math.max(first + 1, Math.ceil(high / step - 1e-9));
      const spare = (last * step - high + (low - first * step)) / span;
      return { step, first, last, spare, off: Math.abs(last - first - count) };
    })
    .filter(({ first, last }) => last - first <= count + 2);
  const [best] = choices.sort((a, b) =>
    a.spare <= 0.1 && b.spare <= 0.1
      ? a.off - b.off || a.spare - b.spare
      : a.spare - b.spare || a.off - b.off,
  );
  const { step, first, last } = best!;
  return Array.from(
    { length: last - first + 1 },
    (_, at) => +((first + at) * step).toPrecision(12),
  );
}

/** Which of `count` labels, spread over `span` pixels, fit without touching. The last one always. */
export function labelsAt(count: number, span: number, slot: number) {
  const last = count - 1;
  if (last <= 0) return new Set(count ? [0] : []);
  for (let shown = Math.min(count, Math.floor(span / slot) + 1); shown > 2; shown--) {
    if (Math.floor(last / (shown - 1)) * (span / last) < slot) continue;
    return new Set(Array.from({ length: shown }, (_, at) => Math.round((at * last) / (shown - 1))));
  }
  return new Set(span >= slot ? [0, last] : [last]);
}

export const say = (value: number, format?: Intl.NumberFormatOptions) =>
  write.number(value, format);
export const sayShort = (value: number, format?: Intl.NumberFormatOptions) =>
  write.number(value, {
    ...format,
    ...(Math.abs(value) >= 10_000 && { notation: 'compact' }),
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.abs(value) >= 10_000 || Number.isInteger(value) ? 1 : 2,
  });

/** How a value moved since the point before: "+12" to see, "Up 12" to hear. */
export function movedBy(
  value: number | undefined,
  before: number | undefined,
  format?: Intl.NumberFormatOptions,
) {
  if (value === undefined || before === undefined) return {};
  const moved = Math.round((value - before) * 1e6) / 1e6;
  if (moved === 0) return { change: '±0', said: 'no change' };
  // Between two percents the difference is in points.
  const isShare = format?.style === 'percent';
  const size = isShare
    ? `${write.number(Math.abs(moved) * 100, { maximumFractionDigits: 1 })} points`
    : write.number(Math.abs(moved), format);
  return {
    change: `${moved > 0 ? '+' : '−'}${size}`,
    said: `${moved > 0 ? 'up' : 'down'} ${size}`,
  };
}

/** While new data is on its way, the chart keeps what it showed. */
export function useHeld<T extends { labels: string[] }>(loading: boolean | undefined, data: T) {
  const key = loading ? '' : JSON.stringify(data);
  const [held, setHeld] = useState({ key, data });
  if (!loading && held.key !== key) setHeld({ key, data });
  return loading && held.data.labels.length ? held.data : data;
}

/** Arrows, Home and End read the points. Escape puts the reading away. */
export function pointAfter(
  event: { key: string; preventDefault: () => void; stopPropagation: () => void },
  now: number | undefined,
  last: number,
  first: number,
) {
  if (event.key === 'Escape' && now !== undefined) {
    event.stopPropagation();
    return undefined;
  }
  const at = now ?? first;
  const next = {
    ArrowLeft: now === undefined ? first : at - 1,
    ArrowRight: now === undefined ? first : at + 1,
    Home: 0,
    End: last,
  }[event.key];
  if (next === undefined) return now;
  event.preventDefault();
  return Math.max(0, Math.min(last, next));
}

const changeMs = 280;
/** The same shape as `--part-glide`, close enough to hold the axis and the line together. */
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

const groupsOf = (all: Record<string, number>) => {
  const made = new Map<string, string[]>();
  for (const key of Object.keys(all)) {
    const name = key.split('\n')[0]!;
    made.set(name, [...(made.get(name) ?? []), key]);
  }
  return made;
};

/**
 * A group is all keys with the same start before a line break, in order. When none of a group's
 * keys were there before, each takes the old value at the same place along the group.
 */
function placedFrom(goal: Record<string, number>, from: Record<string, number>) {
  const before = groupsOf(from);
  const start = { ...from };
  for (const [name, keys] of groupsOf(goal)) {
    const old = before.get(name);
    if (!old || keys.some((key) => key in from)) continue;
    for (const [at, key] of keys.entries()) {
      start[key] = from[old[Math.round((at / Math.max(keys.length - 1, 1)) * (old.length - 1))]!]!;
    }
  }
  return start;
}

/**
 * Numbers that move to their new value on one clock, so the line, its axis and its area arrive together.
 * A change in the middle of a move starts from what shows.
 */
export function useMoving(values: Record<string, number>) {
  const [shown, setShown] = useState(values);
  const now = useRef(values);
  const text = JSON.stringify(values);
  useLayoutEffect(() => {
    const goal: Record<string, number> = JSON.parse(text);
    const from = placedFrom(goal, now.current);
    const show = (next: Record<string, number>) => {
      now.current = next;
      setShown(next);
    };
    const keys = Object.keys(goal);
    if (keys.every((key) => now.current[key] === goal[key])) return;
    if (skipsMotion()) return show(goal);
    const part = (by: number) =>
      Object.fromEntries(
        keys.map((key) => {
          const to = goal[key]!;
          const was = from[key] ?? to;
          return [key, was + (to - was) * by];
        }),
      );
    show(part(0));
    const start = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const share = Math.min(1, Math.max(0, time - start) / changeMs);
      show(share === 1 ? goal : part(ease(share)));
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return (key: string) => shown[key] ?? values[key] ?? 0;
}
