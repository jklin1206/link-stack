'use client';
import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { skipsMotion } from '../../base/keyboard';
import '../../base/base.css';
import './EdgeStrip.css';

export type EdgeStripProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * The things in the row move their own focus, such as tabs, or each is its own stop, such as the
   * links of a menu. Without it the row is one tab stop, and the arrow keys walk it.
   */
  ownKeys?: boolean;
};

const chosen =
  '[aria-selected="true"], [aria-pressed="true"], [aria-current]:not([aria-current="false"])';
const reachable = 'button:not(:disabled), a[href], [tabindex]';
/** The width of the fade. What comes into view stops short of it. */
const room = 24;

/** Turns the row, and never the page. */
const reveal = (strip: HTMLElement, thing: Element, behavior: ScrollBehavior) => {
  const view = strip.getBoundingClientRect();
  const box = thing.getBoundingClientRect();
  const before = box.left - view.left - room;
  const after = box.right - view.right + room;
  const by = before < 0 ? before : after > 0 ? Math.min(after, before) : 0;
  if (by) strip.scrollBy({ left: by, behavior });
};

/** A row of things that may not fit. It scrolls sideways and fades where more is. */
export function EdgeStrip({ ownKeys, className, role, children, ...rest }: EdgeStripProps) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const strip = root.current!;
    const things = () => [...strip.querySelectorAll<HTMLElement>(reachable)];
    let stop: HTMLElement | undefined;
    let shown = new Set<Element>();

    let resting = 0;
    /** Half a word at the start reads as another word, so a thing cut there does not show. */
    const hideCut = () => {
      const view = strip.getBoundingClientRect().left;
      const cut = things()
        .map((each) => each.getBoundingClientRect())
        .find((box) => box.left < view - 1 && box.right > view);
      const width = cut ? Math.ceil(cut.right - view) : 0;
      // One wider than half the row stays, or the row would look empty.
      const isShort = width < strip.clientWidth / 2;
      strip.style.setProperty('--part-strip-cut', `${isShort ? width : 0}px`);
    };
    const fade = () => {
      const at = Math.abs(strip.scrollLeft);
      strip.toggleAttribute('data-before', at > 1);
      strip.toggleAttribute('data-after', at < strip.scrollWidth - strip.clientWidth - 1);
      // Only once it rests, so nothing blinks while it moves.
      strip.style.removeProperty('--part-strip-cut');
      clearTimeout(resting);
      resting = window.setTimeout(hideCut, 120);
    };
    const oneStop = () => {
      if (ownKeys) return;
      const all = things();
      if (!stop || !all.includes(stop)) stop = all.find((each) => each.matches(chosen)) ?? all[0];
      for (const each of all) {
        const index = each === stop ? 0 : -1;
        if (each.tabIndex !== index) each.tabIndex = index;
      }
    };
    /** Brings what was chosen since the last look into view. */
    const follow = (behavior: ScrollBehavior) => {
      const now = [...strip.querySelectorAll(chosen)];
      const fresh = now.find((each) => !shown.has(each));
      shown = new Set(now);
      if (fresh) reveal(strip, fresh, behavior);
    };
    const look = () => {
      oneStop();
      follow(skipsMotion() ? 'instant' : 'smooth');
      fade();
    };

    const focus = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return;
      if (target.matches(reachable)) stop = target;
      oneStop();
      // A tap focuses before it clicks, and a row that moves under the finger loses the click.
      if (target.matches(':focus-visible')) reveal(strip, target, 'instant');
    };
    const keys = (event: KeyboardEvent) => {
      if (ownKeys || event.altKey || event.ctrlKey || event.metaKey) return;
      const all = things();
      const at = all.indexOf(event.target as HTMLElement);
      if (at < 0) return;
      const next = {
        ArrowRight: (at + 1) % all.length,
        ArrowLeft: (at - 1 + all.length) % all.length,
        Home: 0,
        End: all.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      all[next]!.focus();
    };
    /* A wheel that only goes up and down turns the row, until the row ends. Then the page scrolls. */
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
        return;
      const before = strip.scrollLeft;
      strip.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 20 : 1);
      if (strip.scrollLeft !== before) event.preventDefault();
    };

    oneStop();
    follow('instant');
    fade();
    const sizes = new ResizeObserver(fade);
    sizes.observe(strip);
    for (const each of strip.children) sizes.observe(each);
    const changes = new MutationObserver(look);
    changes.observe(strip, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ['aria-selected', 'aria-pressed', 'aria-current', 'tabindex', 'disabled'],
    });
    strip.addEventListener('scroll', fade, { passive: true });
    strip.addEventListener('focusin', focus);
    strip.addEventListener('keydown', keys);
    strip.addEventListener('wheel', wheel, { passive: false });
    return () => {
      clearTimeout(resting);
      sizes.disconnect();
      changes.disconnect();
      strip.removeEventListener('scroll', fade);
      strip.removeEventListener('focusin', focus);
      strip.removeEventListener('keydown', keys);
      strip.removeEventListener('wheel', wheel);
    };
  }, [ownKeys]);

  return (
    <div
      {...rest}
      ref={root}
      role={role ?? (rest['aria-label'] && !ownKeys ? 'toolbar' : undefined)}
      className={className ? `part-strip-scroll ${className}` : 'part-strip-scroll'}
    >
      {children}
    </div>
  );
}
