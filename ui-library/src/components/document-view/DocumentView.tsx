'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from '../icon-button/IconButton';
import './DocumentView.css';

export type DocumentViewProps = {
  /** The name of the file. */
  name: string;
  /** One picture or component for each page. It fills the width. */
  pages: ReactNode[];
  /** Places on the pages, such as where the agent read a value. In percent of the page, from the top left. */
  marks?: {
    id: string;
    /** The first page is 1. */
    page: number;
    left: number;
    top: number;
    width: number;
    height: number;
    /** What was read there, such as "Total: $1,556". */
    label: string;
  }[];
  /** The mark that the person looks at. The view goes to it. */
  current?: string | undefined;
  /** Gets nothing once the mark is out of view, so a second press on the value goes there again. */
  onMark?: (id: string | undefined) => void;
};

const sizes = [50, 75, 100, 150, 200];

export function DocumentView({ name, pages, marks = [], current, onMark }: DocumentViewProps) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(100);
  const [seen, setSeen] = useState<string>();
  const scroll = useRef<HTMLDivElement>(null);
  const mark = marks.find(({ id }) => id === current);
  if (seen !== current) {
    setSeen(current);
    if (mark) setPage(mark.page);
  }
  const place = `${current} ${page} ${size}`;
  const last = useRef('');
  useLayoutEffect(() => {
    if (last.current === place) return;
    last.current = place;
    const box = scroll.current;
    const at = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !at) return;
    const [outer, inner] = [box.getBoundingClientRect(), at.getBoundingClientRect()];
    box.scrollBy({
      top: inner.top + inner.height / 2 - outer.top - outer.height / 2,
      left: inner.left + inner.width / 2 - outer.left - outer.width / 2,
    });
  });
  const turn = (to: number) => {
    setPage(to);
    if (mark) onMark?.(undefined);
    scroll.current?.scrollTo({ top: 0 });
  };
  const at = sizes.indexOf(size);
  return (
    <section className="part-panel part-document" aria-label={name}>
      <div className="part-top">
        <strong>{name}</strong>
        <div>
          <IconButton
            stays
            icon="minus"
            label="Smaller"
            disabled={at === 0}
            onClick={() => setSize(sizes[at - 1] ?? size)}
          />
          <span aria-live="polite">{size}%</span>
          <IconButton
            stays
            icon="add"
            label="Larger"
            disabled={at === sizes.length - 1}
            onClick={() => setSize(sizes[at + 1] ?? size)}
          />
        </div>
        {pages.length > 1 && (
          <div>
            <IconButton
              stays
              icon="left"
              label="Page before"
              disabled={page <= 1}
              onClick={() => turn(page - 1)}
            />
            <span aria-live="polite">
              {page} of {pages.length}
            </span>
            <IconButton
              stays
              icon="right"
              label="Next page"
              disabled={page >= pages.length}
              onClick={() => turn(page + 1)}
            />
          </div>
        )}
      </div>
      <div
        ref={scroll}
        className="part-scroll"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
        tabIndex={0}
        role="region"
        aria-label="Page"
        onScroll={({ currentTarget }) => {
          const spot = currentTarget
            .querySelector('[aria-pressed="true"]')
            ?.getBoundingClientRect();
          const box = currentTarget.getBoundingClientRect();
          if (spot && (spot.bottom < box.top || spot.top > box.bottom)) onMark?.(undefined);
        }}
      >
        <div className="part-sheet" style={{ width: `${size}%` }}>
          {pages[page - 1]}
          {marks
            .filter((each) => each.page === page)
            .map(({ id, left, top, width, height, label }) => (
              <button
                key={id}
                type="button"
                className="part-spot"
                aria-label={label}
                aria-pressed={id === current}
                title={label}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
                onClick={() => onMark?.(id)}
              />
            ))}
        </div>
      </div>
    </section>
  );
}
