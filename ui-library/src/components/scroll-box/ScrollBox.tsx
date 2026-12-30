'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import './ScrollBox.css';

export type ScrollBoxProps = {
  /** What is in it, such as "Suppliers". */
  label: string;
  children: ReactNode;
  /** The most it takes, in px. With less in it, it is lower and has no soft edge. */
  height?: number;
};

const edge = 64;

export function ScrollBox({ label, children, height = 320 }: ScrollBoxProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = scroller.current!;
    const mark = () => {
      const below = box.scrollHeight - box.clientHeight - box.scrollTop;
      box.parentElement!.style.setProperty(
        '--part-below',
        `${below > 1 ? Math.min(edge, below, box.clientHeight / 4) : 0}px`,
      );
      if (box.scrollHeight > box.clientHeight + 1) box.tabIndex = 0;
      else if (document.activeElement === box) box.tabIndex = -1;
      else box.removeAttribute('tabindex');
    };
    const sizes = new ResizeObserver(mark);
    sizes.observe(box);
    sizes.observe(content.current!);
    box.addEventListener('scroll', mark, { passive: true });
    mark();
    return () => {
      sizes.disconnect();
      box.removeEventListener('scroll', mark);
    };
  }, []);
  return (
    <div className="part-box part-scroll-box">
      <div ref={scroller} role="region" aria-label={label} style={{ maxHeight: height }}>
        <div ref={content}>{children}</div>
      </div>
      <div className="part-blur" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
