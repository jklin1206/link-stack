'use client';
import { useLayoutEffect, useRef } from 'react';
import { IconButton } from '../icon-button/IconButton';
import { curves, durations, skipsMotion } from '../../base/motion';
import './ThemeButton.css';

export type ThemeButtonProps = {
  /** What shows now. When the app follows the computer, what that comes to. */
  theme: 'light' | 'dark';
  /** Give the new theme to `PartsProvider` at once, and keep it for the next visit. */
  onChange: (theme: 'light' | 'dark') => void;
};

const mark = 'data-part-theme-turn';
const mostWaitMs = 200;

let forget = () => {};
/**
 * The browser gives no press to the page while it draws the change. So a press ends the change, and
 * the click goes where the browser would send it: to the nearest thing around both ends of the press.
 */
const passPressOn = (now: ViewTransition, stopWaiting: () => void) => {
  const press = (down: PointerEvent) => {
    forget();
    down.stopImmediatePropagation();
    let from: Element | null = null;
    void now.finished.then(() => {
      from = document.elementFromPoint(down.clientX, down.clientY);
    });
    stopWaiting();
    now.skipTransition();
    const pass = (click: MouseEvent) => {
      if (click.target !== document.documentElement) return;
      click.stopImmediatePropagation();
      click.preventDefault();
      void now.finished.then(() => {
        const under = document.elementFromPoint(click.clientX, click.clientY);
        let target = from;
        while (target && !target.contains(under)) target = target.parentElement;
        if (!under || !target) return;
        target
          .closest<HTMLElement>('a, button, input, textarea, select, summary, [tabindex]')
          ?.focus({ preventScroll: true });
        target.dispatchEvent(new MouseEvent('click', click));
      });
    };
    window.addEventListener('click', pass, { capture: true, once: true });
    const next = () => forget();
    window.addEventListener('pointerdown', next, true);
    forget = () => {
      window.removeEventListener('click', pass, true);
      window.removeEventListener('pointerdown', next, true);
      forget = () => {};
    };
  };
  window.addEventListener('pointerdown', press, true);
  return () => window.removeEventListener('pointerdown', press, true);
};

export function ThemeButton({ theme, onChange }: ThemeButtonProps) {
  const wanted = useRef<{ theme: string; done: () => void }>(undefined);
  const turn = useRef<ViewTransition>(undefined);
  useLayoutEffect(() => {
    if (wanted.current?.theme === theme) wanted.current.done();
  });

  const next = theme === 'dark' ? 'light' : 'dark';
  const change = (button: HTMLElement) => {
    turn.current?.skipTransition();
    if (skipsMotion() || !('startViewTransition' in document)) return onChange(next);
    const { left, top, width, height } = button.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const at = `at ${(x / innerWidth) * 100}% ${(y / innerHeight) * 100}%`;
    const full = (reach / (Math.hypot(innerWidth, innerHeight) / Math.SQRT2)) * 100;

    const page = document.documentElement;
    page.setAttribute(mark, '');
    const now = document.startViewTransition(
      () =>
        new Promise<void>((done) => {
          wanted.current = { theme: next, done };
          setTimeout(done, mostWaitMs);
          onChange(next);
        }),
    );
    turn.current = now;
    const letGo = passPressOn(now, () => wanted.current?.done());
    now.ready.then(
      () =>
        page.animate(
          { clipPath: [`circle(0% ${at})`, `circle(${full}% ${at})`] },
          {
            duration: durations.move,
            easing: curves.move,
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        ),
      () => {},
    );
    void now.finished.finally(() => {
      letGo();
      if (turn.current !== now) return;
      turn.current = undefined;
      page.removeAttribute(mark);
    });
  };
  return (
    <IconButton
      icon={next === 'dark' ? 'moon' : 'sun'}
      label={`Use the ${next} theme`}
      onClick={(event) => change(event.currentTarget)}
    />
  );
}
