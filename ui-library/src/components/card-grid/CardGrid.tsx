'use client';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { enter, move } from '../../base/motion';
import '../../base/base.css';
import './CardGrid.css';

export type CardGridProps = {
  /** What the cards are, for screen readers. */
  label: string;
  items: { id: string; card: ReactNode }[];
  /** The least width of a card, in pixels. As many as fit stand side by side. */
  from?: number;
};

type Place = { left: number; top: number };
const placesOf = (cells: HTMLElement[]) =>
  new Map(cells.map((cell) => [cell.dataset.id!, { left: cell.offsetLeft, top: cell.offsetTop }]));

export function CardGrid({ label, items, from = 300 }: CardGridProps) {
  const root = useRef<HTMLUListElement>(null);
  const places = useRef<Map<string, Place>>(undefined);
  const order = items.map(({ id }) => id).join('\n');

  useLayoutEffect(() => {
    const box = root.current!;
    const cells = [...box.children] as HTMLElement[];
    const before = places.current;
    const now = placesOf(cells);
    places.current = now;
    for (const cell of before ? cells : []) {
      const was = before!.get(cell.dataset.id!);
      const is = now.get(cell.dataset.id!)!;
      if (!was) {
        enter(cell);
        continue;
      }
      // Where a move on the way has brought it.
      const [x = 0, y = 0] = getComputedStyle(cell)
        .translate.split(' ')
        .map((by) => parseFloat(by) || 0);
      const by = { x: was.left - is.left + x, y: was.top - is.top + y };
      if (by.x || by.y) move(cell, by);
    }
    const sizes = new ResizeObserver(() => {
      places.current = placesOf(cells);
    });
    sizes.observe(box);
    return () => sizes.disconnect();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The cards glide when their order changes.
  }, [order]);

  return (
    <ul
      ref={root}
      className="part-box part-card-grid"
      aria-label={label}
      style={{ '--part-card-from': `${from}px` } as CSSProperties}
    >
      {items.map(({ id, card }) => (
        <li key={id} data-id={id}>
          {card}
        </li>
      ))}
    </ul>
  );
}
