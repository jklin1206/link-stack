'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { skipsMotion } from '../../base/motion';
import '../../base/base.css';
import './Swap.css';

export type SwapProps = {
  /** Which place is on screen, such as the id of the open order. */
  place: string;
  children: ReactNode;
  /** False while what the place shows still loads. What was there stays until then. */
  ready?: boolean | undefined;
  /** Which side the new place is on. It slides from there when the swap is narrow. */
  direction?: 'forward' | 'back' | 'none' | undefined;
  /**
   * What happens to the focus in a new place. `title` moves it to the title, `inside` only does so
   * when it was in the old place, and `false` leaves it.
   */
  focus?: 'title' | 'inside' | false | undefined;
  /** A CSS selector for the title, when it is not a heading. */
  title?: string | undefined;
  /** What loads, for screen readers. */
  label?: string | undefined;
};

const narrowUnder = 700;
const slideBy = 24;

/** A thin line at the top that shows when a wait is long enough to notice. */
export function Waiting({ label = 'Loading' }: { label?: string | undefined }) {
  return (
    <div className="part-waiting" role="status" aria-label={label}>
      <i />
    </div>
  );
}

const scrollerAround = (from: Element) => {
  for (let at = from.parentElement; at; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return document.scrollingElement ?? document.documentElement;
};
/** Where an element stands under another, as the numbers of the children on the way. */
const pathOf = (element: Element, under: Element) => {
  const path: number[] = [];
  for (let at = element; at !== under && at.parentElement; at = at.parentElement) {
    path.unshift([...at.parentElement.children].indexOf(at));
  }
  return path.join(' ');
};
const atPath = (under: Element, path: string) =>
  path
    .split(' ')
    .filter(Boolean)
    .reduce<Element | undefined>((at, index) => at?.children[Number(index)], under);
const topOf = (scroller: Element) =>
  scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top;

/**
 * Shows one place at a time. What was there stays until the new one is ready, then they change in
 * one short step. Each place keeps its scroll spot.
 */
export function Swap({
  place,
  children,
  ready = true,
  direction = 'none',
  focus = 'title',
  title,
  label,
}: SwapProps) {
  const [kept, setKept] = useState(() => (ready ? { place, children } : undefined));
  if (ready && (kept?.place !== place || kept.children !== children)) setKept({ place, children });
  const view = ready || !kept ? { place, children } : kept;
  const isAway = view.place !== place;

  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(view.place);
  const spots = useRef(new Map<string, Map<string, number>>());
  const wasInside = useRef(false);
  const endSlide = useRef<() => void>(undefined);

  useLayoutEffect(() => {
    const save = ({ target }: Event) => {
      const box = root.current;
      const page = box?.querySelector(':scope > .part-swap-view');
      if (!box || !page) return;
      const element = target === document ? document.scrollingElement : (target as Element);
      if (!element) return;
      const spot = spots.current.get(shown.current) ?? new Map<string, number>();
      spots.current.set(shown.current, spot);
      if (page.contains(element)) spot.set(pathOf(element, page), element.scrollTop);
      // Around the swap, only how far the person is into the place counts.
      else if (element === scrollerAround(box)) {
        spot.set('around', topOf(element) - box.getBoundingClientRect().top);
      }
    };
    const see = ({ target }: Event) => {
      wasInside.current = !!root.current?.contains(target as Node);
    };
    document.addEventListener('scroll', save, true);
    document.addEventListener('focusin', see);
    wasInside.current = !!root.current?.contains(document.activeElement);
    return () => {
      document.removeEventListener('scroll', save, true);
      document.removeEventListener('focusin', see);
    };
  }, []);

  useLayoutEffect(() => {
    if (shown.current === view.place) return;
    shown.current = view.place;
    const box = root.current!;
    const page = box.querySelector<HTMLElement>(':scope > .part-swap-view')!;
    const spot = spots.current.get(view.place);

    const around = scrollerAround(box);
    const above = topOf(around) - box.getBoundingClientRect().top;
    const into = spot?.get('around') ?? 0;
    if (into > 0) around.scrollTop += into - above;
    else if (above > 0) around.scrollTop -= above;
    for (const [path, top] of spot ?? []) {
      const element = path === 'around' ? undefined : atPath(page, path);
      if (element) element.scrollTop = top;
    }

    if (!skipsMotion()) {
      const slides = direction !== 'none' && box.offsetWidth < narrowUnder;
      const from = slides ? `translateX(${direction === 'back' ? -slideBy : slideBy}px)` : 'none';
      const moving = page.animate(
        [
          { opacity: 0.2, transform: from },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      );
      if (slides) {
        endSlide.current?.();
        const frame = (around as HTMLElement).style;
        const was = frame.overflowX;
        frame.overflowX = 'hidden';
        const end = () => {
          if (endSlide.current !== end) return;
          endSlide.current = undefined;
          frame.overflowX = was;
        };
        endSlide.current = end;
        moving.addEventListener('finish', end);
        moving.addEventListener('cancel', end);
      }
    }

    if (!focus || (focus === 'inside' && !wasInside.current)) return;
    const active = document.activeElement;
    // A person who types elsewhere keeps the field.
    if (active?.matches('input, textarea, [contenteditable="true"]') && !box.contains(active))
      return;
    const heading =
      (title && page.querySelector<HTMLElement>(title)) ||
      page.querySelector<HTMLElement>('[data-part-title], h1, h2, h3') ||
      page;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    const { top, bottom } = heading.getBoundingClientRect();
    if (
      document.documentElement.hasAttribute('data-part-keyboard') &&
      (bottom > innerHeight || top < 0)
    ) {
      heading.scrollIntoView({ block: 'nearest' });
    }
  }, [view.place, direction, focus, title]);

  return (
    <div ref={root} className="part-box part-swap" aria-busy={!ready || undefined}>
      {!ready && kept && <Waiting label={label} />}
      <div
        key={view.place}
        className={kept || ready ? 'part-swap-view' : 'part-swap-view part-late'}
        inert={isAway}
      >
        {view.children}
      </div>
    </div>
  );
}
