'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { skipsMotion } from '../../base/keyboard';
import '../../base/base.css';
import { usePortal } from '../../base/portal';
import './ProductTour.css';

export type TourStep = {
  /** A CSS selector or a ref of the thing it points to. */
  target: string | RefObject<Element | null>;
  title: string;
  text: string;
};

export type ProductTourProps = {
  /** Up to five. */
  steps: TourStep[];
  open: boolean;
  /** `done` after the last step. `skip` when the person left before. */
  onClose: (why: 'done' | 'skip') => void;
  onStep?: ((at: number) => void) | undefined;
};

type Box = { top: number; left: number; width: number; height: number };

const gap = 12;
const edge = 12;
const find = (target: TourStep['target']) =>
  typeof target === 'string' ? document.querySelector(target) : target.current;

/** Where the card goes: under the thing, else over it, else beside it, always on screen. */
const placeOf = (of: Box, card: { width: number; height: number }) => {
  const clamp = (value: number, most: number) => Math.max(edge, Math.min(value, most - edge));
  const [right, bottom] = [innerWidth - card.width, innerHeight - card.height];
  const centred = of.left + of.width / 2 - card.width / 2;
  if (of.top + of.height + gap + card.height + edge <= innerHeight) {
    return { top: of.top + of.height + gap, left: clamp(centred, right) };
  }
  if (of.top - gap - card.height >= edge) {
    return { top: of.top - gap - card.height, left: clamp(centred, right) };
  }
  const beside =
    of.left + of.width + gap + card.width + edge <= innerWidth
      ? of.left + of.width + gap
      : of.left - gap - card.width;
  if (beside >= edge) return { top: clamp(of.top, bottom), left: beside };
  return { top: bottom - edge, left: clamp(centred, right) };
};

export function ProductTour({ open, ...props }: ProductTourProps) {
  return open && props.steps.length > 0 ? <Tour {...props} /> : null;
}

function Tour({ steps, onClose, onStep }: Omit<ProductTourProps, 'open'>) {
  const portal = usePortal();
  const [at, setAt] = useState(0);
  const step = steps[Math.min(at, steps.length - 1)]!;
  const last = at >= steps.length - 1;
  const [box, setBox] = useState<Box | null>(null);
  const [place, setPlace] = useState<{ top: number; left: number }>();
  const card = useRef<HTMLDivElement>(null);
  const before = useRef<Element | null>(null);
  const id = useId();

  const close = (why: 'done' | 'skip') => {
    onClose(why);
    if (before.current instanceof HTMLElement && before.current.isConnected) {
      before.current.focus({ preventScroll: true });
    }
  };
  const move = (to: number) => {
    if (to >= steps.length) return close('done');
    if (to < 0) return;
    setAt(to);
    onStep?.(to);
  };
  const latest = useRef({ close, move, at });
  useLayoutEffect(() => {
    latest.current = { close, move, at };
  });

  useEffect(() => {
    before.current ??= document.activeElement;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) latest.current.close('skip');
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);

  useEffect(() => {
    find(step.target)?.scrollIntoView({
      block: 'center',
      behavior: skipsMotion() ? 'instant' : 'smooth',
    });
    card.current?.setAttribute('data-step', String(at + 1));
    card.current?.focus({ preventScroll: true });
  }, [at, step.target]);

  // The thing can move by scroll, layout or new data, so its place is read on every frame.
  useLayoutEffect(() => {
    let frame = 0;
    let was = '';
    const follow = () => {
      const found = find(step.target)?.getBoundingClientRect();
      const size = { width: card.current!.offsetWidth, height: card.current!.offsetHeight };
      const of = found?.width
        ? { top: found.top, left: found.left, width: found.width, height: found.height }
        : null;
      const now = JSON.stringify([at, of, size, innerWidth, innerHeight]);
      if (now !== was) {
        was = now;
        setBox(of);
        setPlace(
          of
            ? placeOf(of, size)
            : { top: (innerHeight - size.height) / 2, left: (innerWidth - size.width) / 2 },
        );
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [step.target, at]);

  return createPortal(
    <div className="part-tour">
      {box && (
        <i
          className="part-tour-spot"
          aria-hidden="true"
          style={{
            top: box.top - 4,
            left: box.left - 4,
            width: box.width + 8,
            height: box.height + 8,
          }}
        />
      )}
      <div
        ref={card}
        className="part-box part-tour-card"
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        tabIndex={-1}
        style={place ?? { opacity: 0 }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') move(at + 1);
          if (event.key === 'ArrowLeft') move(at - 1);
        }}
      >
        <div>
          <strong id={`${id}-title`}>{step.title}</strong>
          <IconButton icon="cross" label="Skip the tour" onClick={() => close('skip')} />
        </div>
        <p id={`${id}-text`}>{step.text}</p>
        <div>
          <span>
            {at + 1} of {steps.length}
          </span>
          {at > 0 && (
            <Button quiet onClick={() => move(at - 1)}>
              Back
            </Button>
          )}
          <Button once onClick={() => move(at + 1)}>
            {last ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </div>,
    portal ?? document.body,
  );
}
