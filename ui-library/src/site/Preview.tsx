import { Component, createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { examplesOf, type Level, type Part } from './library';
import { thumbs } from './thumbs';

const naturalWidth: Record<Level, number> = {
  Screens: 1180,
  Flows: 860,
  Blocks: 460,
  Controls: 300,
};

const wideParts: Record<string, number> = {
  board: 940,
  'month-view': 860,
  gantt: 860,
  'data-grid': 760,
  'plan-cards': 760,
  'line-items': 640,
  'split-view': 700,
  'place-map': 640,
  'condition-builder': 640,
};

/** One broken example must not take the whole library down. */
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override render() {
    return this.state.failed ? <p role="alert">This example failed.</p> : this.props.children;
  }
}

/** The real part, small and out of reach of the pointer and keyboard. It renders once it comes near. */
export function Preview({ part }: { part: Part }) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const [contentHeight, setContentHeight] = useState(0);
  const [isNear, setNear] = useState(false);

  useEffect(() => {
    const sizes = new ResizeObserver(([entry]) => setSpace(entry!.contentRect));
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return;
        setNear(true);
        near.disconnect();
      },
      { rootMargin: '600px' },
    );
    sizes.observe(box.current!);
    near.observe(box.current!);
    return () => {
      sizes.disconnect();
      near.disconnect();
    };
  }, []);

  const isShown = isNear && space.width > 0;
  useEffect(() => {
    if (!isShown) return;
    const sizes = new ResizeObserver(([entry]) => setContentHeight(entry!.contentRect.height));
    sizes.observe(content.current!);
    return () => sizes.disconnect();
  }, [isShown]);

  const natural = wideParts[part.id] ?? naturalWidth[part.level];
  const scale =
    part.level === 'Screens'
      ? space.width / natural
      : Math.min(1, (space.width - 32) / natural, (space.height - 32) / (contentHeight || 1));
  return (
    <div ref={box} className="preview" data-level={part.level} inert>
      {isShown && (
        <div ref={content} style={{ width: natural, transform: `scale(${scale})` }}>
          <Safe>{createElement(thumbs[part.id] ?? examplesOf(part)[0]!.Example)}</Safe>
        </div>
      )}
    </div>
  );
}

export { Safe };
