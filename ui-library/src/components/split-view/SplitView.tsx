'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import '../../base/keyboard';
import { Swap, type SwapProps } from '../swap/Swap';
import '../../base/base.css';
import './SplitView.css';

export type SplitViewProps = {
  /** What the line divides, for screen readers, such as "List and detail". */
  label: string;
  start: ReactNode;
  end: ReactNode;
  /** What the second side shows, such as the id of the chosen row. A new one swaps in as one step. */
  place?: string | undefined;
  /** False while the second side loads. The old one stays until then. */
  ready?: SwapProps['ready'];
  /** Which side the new one is on, for a narrow split. */
  direction?: SwapProps['direction'];
  /** The share of the first side at the start, in percent. */
  size?: number;
  /** The smallest share of each side, in percent. */
  min?: number;
  /** Runs once the person lets go, so the app can keep it. */
  onSize?: (size: number) => void;
  /** A name for this split. With it, the browser keeps the size that the person chose. */
  remember?: string;
};

const holdsAt = 1.5;
const keyOf = (name: string) => `part-split ${name}`;

/** Fills the box around it. When it is narrow, the sides stand under each other. */
export function SplitView({
  label,
  start,
  end,
  place,
  ready,
  direction,
  size = 50,
  min = 25,
  onSize,
  remember,
}: SplitViewProps) {
  const [share, setShare] = useState(size);
  const [isHeld, setHeld] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const limit = (to: number) => Math.round(Math.min(100 - min, Math.max(min, to)) * 10) / 10;
  const keep = (to: number) => {
    onSize?.(to);
    if (!remember) return;
    try {
      localStorage.setItem(keyOf(remember), String(to));
    } catch {
      // The browser may keep nothing. The size still works.
    }
  };
  const jump = (to: number) => {
    setShare(limit(to));
    keep(limit(to));
  };
  const before = useRef(share);
  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    if (!remember) return;
    try {
      const kept = Number(localStorage.getItem(keyOf(remember)));
      // oxlint-disable-next-line react/set-state-in-effect -- The server cannot read what the browser kept.
      if (kept) setShare(Math.min(100 - min, Math.max(min, kept)));
    } catch {
      // As above.
    }
  }, [remember, min]);
  return (
    <div
      ref={root}
      className="part-box part-split"
      data-held={isHeld ? '' : undefined}
      data-limit={share <= min ? 'low' : share >= 100 - min ? 'high' : undefined}
      style={{ ['--part-share' as string]: `${share}%` }}
    >
      <div className="part-split-in">
        <div>{start}</div>
        <div
          role="separator"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- A line that moves takes the focus.
          tabIndex={0}
          aria-label={label}
          aria-orientation="vertical"
          aria-valuemin={min}
          aria-valuemax={100 - min}
          aria-valuenow={Math.round(share)}
          aria-valuetext={`${Math.round(share)} percent`}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && isHeld) {
              event.stopPropagation();
              setHeld(false);
              return setShare(before.current);
            }
            const to = {
              ArrowLeft: share - 5,
              ArrowRight: share + 5,
              Home: min,
              End: 100 - min,
              Enter: size,
            }[event.key];
            if (to === undefined) return;
            event.preventDefault();
            jump(to);
          }}
          onDoubleClick={() => jump(size)}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            before.current = share;
            setHeld(true);
            event.currentTarget.focus({ preventScroll: true });
          }}
          onPointerMove={(event) => {
            const box = root.current?.getBoundingClientRect();
            if (!isHeld || !box) return;
            const to = ((event.clientX - box.left) / box.width) * 100;
            // The size it started with holds the line a little.
            setShare(limit(Math.abs(to - size) < holdsAt ? size : to));
          }}
          onPointerUp={() => {
            if (isHeld) keep(share);
            setHeld(false);
          }}
          onPointerCancel={() => setHeld(false)}
        />
        <div>
          {place === undefined ? (
            end
          ) : (
            <Swap place={place} ready={ready} direction={direction}>
              {end}
            </Swap>
          )}
        </div>
      </div>
    </div>
  );
}
