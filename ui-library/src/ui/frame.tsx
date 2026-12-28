'use client';
import {
  createContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type RefObject,
} from 'react';
import './keyboard';
import './frame.css';

/* What the app frame and the public frame share. */

/** True inside the `main` of a frame, so a screen there does not bring a second one. */
export const InFrame = createContext(false);

/** The place last pressed. It stays outside React, because the next screen brings its own frame. */
let pressed: { id: string; at: number } | undefined;
export const goesTo = (id: string) => {
  pressed = { id, at: performance.now() };
};

const focusOn = (target: HTMLElement) => {
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus();
};

/** The page's own title, when it shows one. */
const titleIn = (page: HTMLElement) =>
  [...page.querySelectorAll<HTMLElement>('h1')].find((each) => each.checkVisibility());

/** The address or the words of a link or a button, its row, and its place among those with the same. */
type Mark = { name: string; row: string | undefined; at: number };
/** Where a person was on a page that they left, so Back brings them there again. */
type Stop = { page: string; top: number; mark: Mark | undefined };
/** The pages left behind, the last one at the end. */
let trail: Stop[] = [];
/** The page on screen. It stays outside React, because the next screen brings its own frame. */
let here: Stop | undefined;

const nameOf = (target: Element) => target.getAttribute('href') ?? target.textContent;
const namesakes = (box: Element, name: string) =>
  [...box.querySelectorAll<HTMLElement>('main a[href], main button')].filter(
    (each) => nameOf(each) === name,
  );
/** The words of the row tell buttons with the same words apart, also in another order. */
const rowOf = (target: Element) =>
  target.closest('li, tr, [role="row"], article')?.textContent ?? undefined;
/** What finds a link or a button again after its page was drawn anew. */
const markOf = (box: Element, target: Element): Mark | undefined => {
  const link = target.closest<HTMLElement>('a[href], button');
  if (!link) return undefined;
  const name = nameOf(link);
  return { name, row: rowOf(link), at: namesakes(box, name).indexOf(link) };
};

const focusTitle = (box: HTMLElement | null) => {
  const page = box?.querySelector<HTMLElement>('main');
  const title = page && (titleIn(page) ?? page);
  // A menu or a box that the person has opened meanwhile keeps the focus.
  const layer = document.activeElement?.closest(
    '[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]',
  );
  if (!title || (layer && !layer.closest('[data-ending-style]'))) return;
  title.setAttribute('data-part-title', '');
  focusOn(title);
};

/** After going to another place, its title takes the focus. */
export function useTitleFocus(
  box: RefObject<HTMLElement | null>,
  current: string | undefined,
  /** The page inside the place, such as its address. With it, Back also brings scroll and link back. */
  page: string | undefined,
  /** What scrolls. Give one function that stays the same. */
  scrollerOf: (box: HTMLElement) => Element | null,
) {
  const last = useRef<{ place: string | undefined }>(null);
  useEffect(() => {
    if (page !== undefined) return;
    const isNew = last.current
      ? last.current.place !== current
      : pressed !== undefined && pressed.id === current && performance.now() - pressed.at < 5000;
    last.current = { place: current };
    if (!isNew) return;
    pressed = undefined;
    // After a menu that closes has given the focus back.
    setTimeout(() => focusTitle(box.current), 50);
  }, [box, current, page]);

  // Before the browser draws, so no scroll of the new page is taken for one of the old.
  useLayoutEffect(() => {
    const frame = box.current;
    if (page === undefined || !frame) return;
    const view = scrollerOf(frame);
    if (here?.page !== page) {
      const isBack = trail.at(-1)?.page === page;
      const back = isBack ? trail.pop() : undefined;
      if (here && !isBack) trail = [...trail, here].slice(-20);
      const isFirst = !here;
      here = { page, top: back?.top ?? 0, mark: back?.mark };
      if (!isFirst) {
        const { top, mark } = here;
        setTimeout(() => {
          const same = mark ? namesakes(frame, mark.name) : [];
          const inRow = same.filter((each) => mark?.row !== undefined && rowOf(each) === mark.row);
          const link = inRow.length === 1 ? inRow[0] : (same[mark?.at ?? 0] ?? same.at(-1));
          if (view) view.scrollTop = top;
          if (link) link.focus({ preventScroll: true });
          else focusTitle(frame);
        }, 50);
      }
    }
    const scrolls = () => {
      if (here?.page === page && view) here.top = view.scrollTop;
    };
    const presses = ({ target }: Event) => {
      if (here?.page !== page || !(target instanceof Element) || !target.closest('main')) return;
      here.mark = markOf(frame, target);
      scrolls();
    };
    view?.addEventListener('scroll', scrolls);
    frame.addEventListener('click', presses, true);
    return () => {
      view?.removeEventListener('scroll', scrolls);
      frame.removeEventListener('click', presses, true);
    };
  }, [box, page, scrollerOf]);
}

/**
 * A phone keyboard covers the page and leaves `dvh` as it was. A frame that fills the window ends
 * above the keyboard.
 */
export function useKeyboardRoom(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      const frame = box.current;
      if (!frame) return;
      frame.style.maxHeight = '';
      const { top, height } = frame.getBoundingClientRect();
      const isCovered = view.scale < 1.01 && innerHeight - view.height > 100;
      if (!isCovered || height < innerHeight * 0.9) return;
      frame.style.maxHeight = `${view.offsetTop + view.height - top}px`;
      if (frame.contains(document.activeElement)) {
        document.activeElement!.scrollIntoView({ block: 'nearest' });
      }
    };
    view.addEventListener('resize', fit);
    return () => view.removeEventListener('resize', fit);
  }, [box]);
}

/**
 * The first stop of the keyboard. It moves the focus to the title of the page and leaves the address
 * alone. `page` is the id of the `main`.
 */
export function SkipLink({ box, page: id }: { box: RefObject<HTMLElement | null>; page: string }) {
  const skip = (event: MouseEvent) => {
    event.preventDefault();
    const page = box.current?.querySelector<HTMLElement>('main');
    if (page) focusOn(titleIn(page) ?? page);
  };
  return (
    <a className="part-skip" href={`#${id}`} onClick={skip}>
      Skip to content
    </a>
  );
}
