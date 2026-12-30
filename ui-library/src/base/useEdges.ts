import { useEffect, useRef } from 'react';

/**
 * Marks where a box that scrolls sideways has more: `data-left` and `data-down` on the box, and
 * `data-right` on its panel. `data-wide` on the panel says the table does not fit.
 */
export function useEdges() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroller = box.current!;
    const table = scroller.querySelector('table')!;
    const panel = scroller.parentElement!;
    const mark = () => {
      const { scrollLeft, scrollTop, clientWidth } = scroller;
      const over = table.offsetWidth - clientWidth;
      scroller.toggleAttribute('data-left', scrollLeft > 0);
      scroller.toggleAttribute('data-down', scrollTop > 0);
      panel.toggleAttribute('data-right', over - scrollLeft > 1);
      panel.toggleAttribute('data-wide', over > 1);
    };
    const watch = new ResizeObserver(mark);
    watch.observe(scroller);
    watch.observe(table);
    scroller.addEventListener('scroll', mark, { passive: true });
    return () => {
      watch.disconnect();
      scroller.removeEventListener('scroll', mark);
    };
  }, []);
  return box;
}
