'use client';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Button } from '../../base/Controls';
import { useLeaving } from '../../base/useLeaving';
import './Lens.css';

export type LensProps = {
  /** What is under the lens, such as "Invoice 20418". */
  label: string;
  /** A picture or a page that stands still. The lens draws it a second time. */
  children: ReactNode;
  /** How many times larger. */
  zoom?: number;
  /** How wide the lens is, in px. */
  size?: number;
};

type Spot = {
  x: number;
  y: number;
  width: number;
  height: number;
  lifted: boolean;
  from: number;
  to: number;
};

const step = 24;
const overFinger = 16;
const besideFinger = 32;
const least = 80;
/** The part of the window that shows this element, from top to bottom. */
const seenOf = (element: Element) => {
  let [top, bottom] = [0, innerHeight];
  for (let at = element.parentElement; at && at !== document.body; at = at.parentElement) {
    if (getComputedStyle(at).overflowY === 'visible') continue;
    const box = at.getBoundingClientRect();
    [top, bottom] = [Math.max(top, box.top), Math.min(bottom, box.bottom)];
  }
  return { top, bottom };
};
const between = (low: number, value: number, high: number) =>
  Math.max(low, Math.min(value, Math.max(low, high)));

export function Lens({ label, children, zoom = 2, size = 160 }: LensProps) {
  const hintId = useId();
  const view = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const isDismissed = useRef(false);
  const [spot, setSpot] = useState<Spot>();
  const [by, setBy] = useState<'pointer' | 'finger' | 'keys'>();
  const { isShown, isLeaving } = useLeaving(by !== undefined);

  const place = (x: number, y: number, lifted = false) => {
    const { width, height, top } = view.current!.getBoundingClientRect();
    const seen = seenOf(view.current!);
    setSpot({
      x: between(0, x, width),
      y: between(0, y, height),
      width,
      height,
      lifted,
      from: seen.top - top,
      to: seen.bottom - top,
    });
  };
  const follow = ({ clientX, clientY, pointerType }: PointerEvent) => {
    const { left, top } = view.current!.getBoundingClientRect();
    place(clientX - left, clientY - top, pointerType === 'touch');
  };
  const keepInView = () =>
    requestAnimationFrame(() =>
      lens.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    );
  const start = (how: 'finger' | 'keys') => {
    const { width, height, top } = view.current!.getBoundingClientRect();
    place(width / 4, (Math.max(0, -top) + Math.min(height, innerHeight - top)) / 2);
    setBy(how);
    if (how === 'keys') keepInView();
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      if (by === 'finger') follow(event);
    } else if (!isDismissed.current) {
      follow(event);
      setBy('pointer');
    }
  };
  const press = (event: KeyboardEvent) => {
    const [x, y] =
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ??
      [];
    if (x === undefined || y === undefined || event.altKey || event.ctrlKey || event.metaKey)
      return;
    event.preventDefault();
    if (!spot) return start('keys');
    if (by === undefined) {
      setBy('keys');
      return keepInView();
    }
    place(spot.x + x * step, spot.y + y * step);
    setBy('keys');
    keepInView();
  };

  useEffect(() => {
    if (by === undefined) return;
    const close = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      isDismissed.current = true;
      setBy(undefined);
    };
    document.addEventListener('keydown', close, true);
    return () => document.removeEventListener('keydown', close, true);
  }, [by]);
  const full = spot ? Math.min(size, spot.width, spot.height) : size;
  const isBeside = !!spot?.lifted && spot.y - full - overFinger < spot.from;
  const isLeft = !!spot && spot.x > spot.width / 2;
  const room = spot ? (isLeft ? spot.x : spot.width - spot.x) - besideFinger : 0;
  const wide = spot && isBeside ? Math.max(least, Math.min(full, room, spot.to - spot.from)) : full;
  const besideAt = (at: Spot) => (isLeft ? at.x - wide - besideFinger : at.x + besideFinger);
  return (
    <div className="part-box part-lens">
      <div
        ref={view}
        className="part-lens-view"
        role="group"
        aria-label={label}
        aria-describedby={hintId}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to move the lens.
        tabIndex={0}
        data-by={by}
        onPointerDown={move}
        onPointerMove={move}
        onPointerEnter={() => {
          isDismissed.current = false;
        }}
        onPointerLeave={({ pointerType }) => {
          if (pointerType === 'touch') return;
          const staysByKey = !isDismissed.current && view.current!.matches(':focus-visible');
          setBy(staysByKey ? 'keys' : undefined);
        }}
        onFocus={(event) => {
          if (event.target === view.current && event.target.matches(':focus-visible'))
            start('keys');
        }}
        onBlur={() => by === 'keys' && setBy(undefined)}
        onKeyDown={press}
      >
        {children}
        {isShown && spot && (
          <div
            ref={lens}
            className="part-lens-glass"
            data-leaving={isLeaving ? '' : undefined}
            inert
            aria-hidden="true"
            style={{
              width: wide,
              height: wide,
              left: between(0, isBeside ? besideAt(spot) : spot.x - wide / 2, spot.width - wide),
              top: spot.lifted
                ? between(spot.from, spot.y - wide - overFinger, spot.to - wide)
                : between(0, spot.y - wide / 2, spot.height - wide),
            }}
          >
            <div
              style={{
                width: spot.width,
                transform: `translate(${wide / 2 - spot.x * zoom}px, ${wide / 2 - spot.y * zoom}px) scale(${zoom})`,
              }}
            >
              {children}
            </div>
          </div>
        )}
      </div>
      <span hidden id={hintId}>
        The arrow keys move a lens over it.
      </span>
      <Button
        quiet
        icon="zoom"
        aria-pressed={by === 'finger'}
        onClick={() => (by === 'finger' ? setBy(undefined) : start('finger'))}
      >
        Magnify
      </Button>
    </div>
  );
}
