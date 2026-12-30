'use client';
import { useEffect, useRef, type RefObject } from 'react';
import '../../base/base.css';
import './ReadingBar.css';

export type ReadingBarProps = {
  /**
   * The box that scrolls. The bar then stands where you put it, such as over the box. Without it,
   * the bar follows the page and stays at the top of the window.
   */
  of?: RefObject<HTMLElement | null>;
};

export function ReadingBar({ of }: ReadingBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const line = bar.current!;
    const boxNow = () => (of ? of.current : document.documentElement);
    const mark = () => {
      const box = boxNow();
      const room = box ? box.scrollHeight - box.clientHeight : 0;
      const share = box && room > 1 ? Math.max(0, Math.min(1, box.scrollTop / room)) : 0;
      line.style.setProperty('--part-read', `${share}`);
    };
    const sizes = new ResizeObserver(mark);
    let seen = new Set<Element>();
    const follow = () => {
      const box = boxNow();
      const inside = of ? (box?.children ?? []) : [document.body, ...document.body.children];
      const now = new Set<Element>([...(box ? [box] : []), ...inside]);
      for (const each of seen) if (!now.has(each)) sizes.unobserve(each);
      for (const each of now) if (!seen.has(each)) sizes.observe(each);
      seen = now;
      mark();
    };
    let frame = 0;
    const content = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(follow);
    });
    const onScroll = (event: Event) => {
      if (event.target === (of ? of.current : document)) mark();
    };
    content.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', mark);
    follow();
    return () => {
      cancelAnimationFrame(frame);
      content.disconnect();
      sizes.disconnect();
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', mark);
    };
  }, [of]);
  return (
    <div
      ref={bar}
      className="part-box part-reading-bar"
      data-page={of ? undefined : ''}
      aria-hidden="true"
    >
      <i />
    </div>
  );
}
