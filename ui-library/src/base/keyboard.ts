const root = typeof document === 'undefined' ? undefined : document.documentElement;
const repeatWithinMs = 400;
let lastPress = -Infinity;
let isRepeat = false;

root?.addEventListener(
  'keydown',
  (event) => {
    root.setAttribute('data-part-keyboard', '');
    if (event.key !== 'Enter' && event.key !== ' ') return;
    isRepeat = event.repeat || event.timeStamp - lastPress < repeatWithinMs;
    lastPress = event.timeStamp;
  },
  true,
);
root?.addEventListener(
  'pointerdown',
  () => {
    root.removeAttribute('data-part-keyboard');
    lastPress = -Infinity;
  },
  true,
);

/** True after a key press, because people repeat those all day, and with reduced motion. */
export const skipsMotion = () =>
  root?.hasAttribute('data-part-keyboard') ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True for the second click of a double click, and for a key that is held or pressed twice. */
export const isRepeatPress = (clickCount: number) =>
  clickCount > 1 || (clickCount === 0 && isRepeat);

const reach =
  'a[href], button:not(:disabled), input:not(:disabled, [type=hidden]), textarea, [tabindex="0"]';
type Place = { element: Element; boxes: { box: Element; at: number }[] };
/** The last places of the focus, the newest first. */
let places: Place[] = [];

/** When the thing with the focus goes away, the next one in its part takes it. Only for the keyboard. */
const keepFocus = () => {
  if (!root?.hasAttribute('data-part-keyboard') || document.activeElement !== document.body) return;
  if (!places[0] || places[0].element.isConnected) return;
  for (const { box, at } of places.flatMap(({ boxes }) => boxes)) {
    if (!box.isConnected) continue;
    const all = [...box.querySelectorAll<HTMLElement>(reach)].filter((each) =>
      each.checkVisibility(),
    );
    const next = all[Math.min(at, all.length - 1)];
    if (next) return next.focus();
  }
};
root?.addEventListener('focusin', ({ target }) => {
  if (!(target instanceof Element) || places[0]?.element === target) return;
  const boxes: Place['boxes'] = [];
  let box = target.parentElement?.closest('.part-box, .part-panel');
  while (box && !box.matches('.part-app')) {
    boxes.push({ box, at: [...box.querySelectorAll(reach)].indexOf(target) });
    box = box.parentElement?.closest('.part-box, .part-panel');
  }
  places = [{ element: target, boxes }, ...places].slice(0, 6);
});
if (root) {
  new MutationObserver(() => {
    if (places[0] && !places[0].element.isConnected) setTimeout(keepFocus, 50);
  }).observe(root, { childList: true, subtree: true });
}

/* Where the focus goes when a layer closes. */
type Stop = { element: HTMLElement; ancestors: Element[]; x: number; y: number };
/** What had the focus lately, the newest first. */
let stops: Stop[] = [];
let paletteChoseAt = -Infinity;
/** `CommandPalette` says that a command was chosen, so what it opens does not go back to it. */
export const choseFromPalette = () => {
  paletteChoseAt = performance.now();
};
/** What closes when something in it is chosen, so it cannot be a place to go back to. */
const passing = '[role="menu"], .part-palette, .part-pick';
const remember = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement) || target.closest(passing)) return;
  const ancestors: Element[] = [];
  for (let at = target.parentElement; at && at !== document.body; at = at.parentElement) {
    ancestors.push(at);
  }
  const { left, top } = target.getBoundingClientRect();
  stops = [
    { element: target, ancestors, x: left, y: top },
    ...stops.filter((each) => each.element !== target),
  ].slice(0, 12);
};
root?.addEventListener('focusin', ({ target }) => remember(target));
/* Safari gives a pressed button no focus. */
root?.addEventListener(
  'click',
  ({ target }) => target instanceof Element && remember(target.closest(reach)),
  true,
);

/** A button that sends, saves or deletes. A key pressed once too often must not reach it. */
const decides = (element: Element) =>
  element.matches(
    '.part-button:not([data-quiet]), [data-danger], [type="submit"], .part-split-button button',
  );
const usable = (element: HTMLElement) =>
  element.isConnected && element.checkVisibility() && !element.matches(':disabled');

export const layers = '[role="dialog"], [role="alertdialog"], .part-popup';
const isClosedLayer = (box: Element) =>
  box.matches(layers) && (!box.isConnected || box.matches('[data-ending-style]'));

function neighborOf({ ancestors, x, y }: Stop) {
  for (const box of ancestors) {
    if (!box.isConnected) continue;
    let best: HTMLElement | undefined;
    let least = Infinity;
    for (const each of box.querySelectorAll<HTMLElement>(`${reach}, select`)) {
      if (!usable(each) || decides(each) || each.closest('[inert], [data-ending-style]')) continue;
      const { left, top } = each.getBoundingClientRect();
      // The row that took the place counts as nearer than one beside it.
      const far = Math.hypot((left - x) / 4, top - y);
      if (far < least) [best, least] = [each, far];
    }
    if (best) return best;
  }
  const page = document.querySelector<HTMLElement>('main, h1');
  if (page && !page.hasAttribute('tabindex')) page.tabIndex = -1;
  return page;
}

/**
 * Call it with the box of a layer when the box appears, and return what it gives as the cleanup of
 * the ref. When the box goes, the focus is back on what opened it. When that is gone, or the layer
 * was opened from the command palette and it would be a deciding button, it goes to `returnTo` or
 * the nearest neighbor.
 */
export function givesFocusBack(
  layer: HTMLElement | null,
  returnTo?: { current: HTMLElement | null },
) {
  if (!layer) return;
  const before = stops.filter(({ element }) => !layer.contains(element));
  const isFromPalette = performance.now() - paletteChoseAt < 1000;
  return () => {
    // After the browser and the layer itself have moved the focus.
    setTimeout(() => {
      const since = stops.filter(
        (each) =>
          !before.includes(each) &&
          !layer.contains(each.element) &&
          !each.element.closest('.part-toast') &&
          usable(each.element),
      );
      const opener = [...since, ...before].find(
        (each) => ![each.element, ...each.ancestors].some(isClosedLayer),
      );
      if (layer.isConnected || !opener) return;
      const now = document.activeElement;
      const isLost = !now || now === document.body || !now.isConnected;
      const isGone = !usable(opener.element);
      const isUnsafe = isFromPalette && decides(opener.element);
      // A focus that the person or the app has put somewhere stays there, unless a key pressed
      // once too often would decide something there.
      const onDecider = !isLost && decides(now) && (isGone || (isUnsafe && now === opener.element));
      if (!isLost && !onDecider) return;
      if (now?.closest('[role="dialog"], [role="alertdialog"]')) return;
      const next = isGone || isUnsafe ? (returnTo?.current ?? neighborOf(opener)) : opener.element;
      next?.focus({ preventScroll: true });
    }, 30);
  };
}

/* A phone keyboard covers the bottom of the window. Layers read its height and stay above it. */
const view = typeof window === 'undefined' ? undefined : window.visualViewport;
view?.addEventListener('resize', () => {
  const covered = view.scale > 1.01 ? 0 : Math.max(0, innerHeight - view.height - view.offsetTop);
  root?.style.setProperty('--part-keyboard-inset', `${Math.round(covered)}px`);
  const field = document.activeElement;
  if (field?.matches('input, textarea, [contenteditable]') && field.closest('.part-box')) {
    // After the layer has moved up.
    requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest' }));
  }
});
