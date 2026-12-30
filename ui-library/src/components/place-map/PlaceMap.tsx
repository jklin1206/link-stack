'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import '../../base/base.css';
import { placeOf, world, worldPath } from './worldDots';
import './PlaceMap.css';

export type PlaceMapProps = {
  /** What it shows, such as "Where the shipments are". */
  label: string;
  /** Between 56 degrees south and 71 degrees north. What lies further out stands at the edge. */
  places: {
    id: string;
    name: string;
    lat: number;
    lng: number;
    /** A few words under the name, such as "12 shipments". */
    note?: string;
  }[];
};

type Point = { x: number; y: number };
type Box = { x: number; y: number; width: number; height: number };
const mark = 8;
/** Rounded, because the last digits differ between a server and a browser. */
const percent = (share: number) => `${(share * 100).toFixed(2)}%`;
const numberSize = 20;
const near = (a: Point, b: Point, reach: number) => Math.hypot(a.x - b.x, a.y - b.y) < reach;
const meets = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** For each mark, the first one that it would cover, or itself. */
function sharedMarks(marks: Point[]) {
  const kept: number[] = [];
  return marks.map((each, at) => {
    const same = kept.find((first) => near(marks[first]!, each, numberSize));
    if (same === undefined) kept.push(at);
    return same ?? at;
  });
}

/** A spot beside its mark for each name, or nothing when one of them has no room. */
function spotsFor(
  marks: Point[],
  sizes: { width: number; height: number }[],
  map: { width: number; height: number },
) {
  if (marks.some((a, at) => marks.slice(0, at).some((b) => near(a, b, mark * 2)))) return;
  const taken: Box[] = marks.map(({ x, y }) => ({
    x: x - mark,
    y: y - mark,
    width: mark * 2,
    height: mark * 2,
  }));
  const spots: Box[] = [];
  for (const [at, { width, height }] of sizes.entries()) {
    const { x, y } = marks[at]!;
    const free = [
      { x: x + mark, y: y - height / 2 },
      { x: x - mark - width, y: y - height / 2 },
      { x: x - width / 2, y: y + mark },
      { x: x - width / 2, y: y - mark - height },
    ]
      .map((spot) => ({ ...spot, width, height }))
      .find(
        (box) =>
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + width <= map.width &&
          box.y + height <= map.height &&
          !taken.some((other) => meets(box, other)),
      );
    if (!free) return;
    taken.push(free);
    spots.push(free);
  }
  return spots;
}

export function PlaceMap({ label, places }: PlaceMapProps) {
  const map = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [{ spots, shared }, setFit] = useState<{ spots?: Box[] | undefined; shared: number[] }>({
    shared: places.map((_, at) => at),
  });
  const shares = places.map(({ lat, lng }) => placeOf(lat, lng));
  const key = JSON.stringify(places);

  useLayoutEffect(() => {
    const fit = () => {
      const { offsetWidth: width, offsetHeight: height } = map.current!;
      const marks = (JSON.parse(key) as PlaceMapProps['places']).map(({ lat, lng }) => {
        const { x, y } = placeOf(lat, lng);
        return { x: x * width, y: y * height };
      });
      const box = map.current!.parentElement!;
      const wasNamed = box.hasAttribute('data-named');
      box.toggleAttribute('data-named', true);
      const sizes = [...list.current!.querySelectorAll('p')].map((each) => ({
        width: each.offsetWidth,
        height: each.offsetHeight,
      }));
      box.toggleAttribute('data-named', wasNamed);
      const next = { spots: spotsFor(marks, sizes, { width, height }), shared: sharedMarks(marks) };
      setFit((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(map.current!);
    for (const each of list.current!.querySelectorAll('p')) watch.observe(each);
    return () => watch.disconnect();
  }, [key]);

  const kept = [...new Set(shared)];
  const numberOf = (at: number) => kept.indexOf(shared[at] ?? at) + 1 || kept.length + 1;

  return (
    <section
      className="part-panel part-place-map"
      aria-label={label}
      data-named={spots ? '' : undefined}
    >
      <div ref={map} className="part-map" aria-hidden="true">
        <svg viewBox={`${world.left} ${world.top} ${world.width} ${world.height}`}>
          <path d={worldPath} />
        </svg>
        {shares.map(
          ({ x, y }, at) =>
            (spots || shared[at] === at) && (
              <i key={places[at]!.id} style={{ left: percent(x), top: percent(y) }}>
                {!spots && numberOf(at)}
              </i>
            ),
        )}
      </div>
      <ol ref={list}>
        {places.map(({ id, name, note }, at) => {
          const spot = spots?.[at];
          return (
            <li key={id} style={spot && { left: spot.x, top: spot.y }}>
              {!spots && <span aria-hidden="true">{numberOf(at)}</span>}
              <p>
                <strong>{name}</strong>
                {note && <span>{note}</span>}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
