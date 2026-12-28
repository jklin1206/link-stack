import { curves, durations, skipsMotion } from './motion';

export type DragPoint = {
  /** Where the hand is, in the window. */
  x: number;
  y: number;
  /** Where inside the thing the hand took it. */
  grabX: number;
  grabY: number;
};

export type DragOptions = {
  /** The box that follows the hand. A copy of it lifts; the box itself stays where it is. Leave it out to move nothing. */
  lift?: HTMLElement | undefined;
  /** Where the copy goes, so it keeps the styles of the part. */
  host: HTMLElement;
  /** The box scrolls when the hand comes near its edge. */
  scrollers?: (point: DragPoint) => (Element | null | undefined)[];
  onStart?: (point: DragPoint) => void;
  onMove: (point: DragPoint) => void;
  /** The hand let go. Call `land` with the box where the copy must come to rest. */
  onDrop: (point: DragPoint, land: (to?: () => Element | null | undefined) => void) => void;
  /** Escape, or the system took the pointer. */
  onCancel: () => void;
  /** A press that did not become a drag. */
  onTap?: (point: DragPoint) => void;
};

const slop = 5;
/** A finger rests this long before the thing lifts, so that a swipe still scrolls. */
const holdMs = 260;
const holdSlop = 8;
const edge = 56;
const fastest = 18;

/** Scrolls a box that has the point near one of its edges. It says if anything moved. */
function scrollNear(box: Element, x: number, y: number) {
  const rect = box.getBoundingClientRect();
  // A hand that went a little past the edge still means that way.
  if (x < rect.left - edge || x > rect.right + edge) return false;
  if (y < rect.top - edge || y > rect.bottom + edge) return false;
  const speed = (into: number) => Math.ceil(Math.min(1, into / edge) ** 2 * fastest);
  const by = (at: number, from: number, to: number) => {
    const size = Math.min(edge, (to - from) / 4);
    if (at < from + size) return -speed(from + size - at);
    return at > to - size ? speed(at - (to - size)) : 0;
  };
  const [left, top] = [box.scrollLeft, box.scrollTop];
  box.scrollBy(
    box.scrollWidth > box.clientWidth ? by(x, rect.left, rect.right) : 0,
    box.scrollHeight > box.clientHeight ? by(y, rect.top, rect.bottom) : 0,
  );
  return box.scrollLeft !== left || box.scrollTop !== top;
}

const eat = (click: Event) => {
  click.preventDefault();
  click.stopPropagation();
};
/** The click that follows a drag must not open the thing. */
function eatClick() {
  window.addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', eat, true), 0);
}

/**
 * Follows one pointer from a press to its end. A mouse or a pen drags after a few pixels; a finger
 * after a short hold, so the page can still be swiped. Call it from `onPointerDown`.
 */
export function drag(
  event: { nativeEvent: PointerEvent; currentTarget: Element },
  options: DragOptions,
) {
  const down = event.nativeEvent;
  if (down.button !== 0 || !down.isPrimary) return;
  const source = options.lift ?? (event.currentTarget as HTMLElement);
  const from = source.getBoundingClientRect();
  const target = down.target as HTMLElement;
  const isTouch = down.pointerType === 'touch';
  const grab = { grabX: down.clientX - from.left, grabY: down.clientY - from.top };
  let point: DragPoint = { x: down.clientX, y: down.clientY, ...grab };
  let isDragging = false;
  let ghost: HTMLElement | undefined;
  let origin = { x: 0, y: 0 };
  let frame = 0;
  let hold = 0;

  const place = () => {
    if (ghost) {
      ghost.style.translate = `${point.x - grab.grabX - origin.x}px ${point.y - grab.grabY - origin.y}px`;
    }
  };
  const tick = () => {
    const moved = (options.scrollers?.(point) ?? []).map(
      (box) => box && scrollNear(box, point.x, point.y),
    );
    if (moved.some(Boolean)) options.onMove(point);
    frame = requestAnimationFrame(tick);
  };
  const begin = () => {
    isDragging = true;
    window.getSelection()?.removeAllRanges();
    if (options.lift) {
      ghost = source.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('data-id');
      ghost.removeAttribute('id');
      ghost.removeAttribute('tabindex');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.setAttribute('data-ghost', '');
      ghost.inert = true;
      Object.assign(ghost.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        right: 'auto',
        bottom: 'auto',
        width: `${from.width}px`,
        height: `${from.height}px`,
        margin: '0',
        translate: '0 0',
        pointerEvents: 'none',
        zIndex: '60',
      });
      options.host.append(ghost);
      // A parent with a transform moves where "fixed" counts from.
      const zero = ghost.getBoundingClientRect();
      origin = { x: zero.left, y: zero.top };
      place();
    }
    document.documentElement.style.cursor = 'grabbing';
    options.onStart?.(point);
    options.onMove(point);
    frame = requestAnimationFrame(tick);
  };

  const end = () => {
    clearTimeout(hold);
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    target.removeEventListener('touchmove', stop);
    target.removeEventListener('contextmenu', stop);
    document.documentElement.style.cursor = '';
  };
  const remove = () => {
    ghost?.remove();
    ghost = undefined;
  };
  const land = (to?: () => Element | null | undefined) => {
    const box = ghost;
    if (!box) return;
    // The new place exists after the next paint of the app.
    requestAnimationFrame(() => {
      const at = to?.() as HTMLElement | null | undefined;
      const rect = at?.getBoundingClientRect();
      if (!at || !rect || skipsMotion()) return remove();
      // One thing, not two: the box in its new place shows when the copy has arrived.
      at.style.visibility = 'hidden';
      box.setAttribute('data-landing', '');
      const landing = box.animate(
        [
          { translate: box.style.translate },
          { translate: `${rect.left - origin.x}px ${rect.top - origin.y}px` },
        ],
        { duration: durations.enter, easing: curves.enter, fill: 'forwards' },
      );
      const arrive = () => {
        at.style.visibility = '';
        remove();
      };
      void landing.finished.then(arrive, arrive);
    });
  };
  const move = (next: PointerEvent) => {
    if (next.pointerId !== down.pointerId) return;
    point = { x: next.clientX, y: next.clientY, ...grab };
    if (!isDragging) {
      const far = Math.hypot(next.clientX - down.clientX, next.clientY - down.clientY);
      if (isTouch) {
        if (far > holdSlop) end();
      } else if (far > slop) begin();
      return;
    }
    place();
    options.onMove(point);
  };
  const up = (next: PointerEvent) => {
    if (next.pointerId !== down.pointerId) return;
    end();
    if (!isDragging) return options.onTap?.(point);
    eatClick();
    options.onDrop(point, land);
  };
  const cancel = () => {
    end();
    remove();
    if (isDragging) options.onCancel();
  };
  const key = (press: KeyboardEvent) => {
    if (press.key !== 'Escape' || !isDragging) return;
    press.preventDefault();
    press.stopPropagation();
    window.addEventListener('pointerup', eatClick, { capture: true, once: true });
    cancel();
  };
  /** Once a finger holds the thing, the page must not scroll under it, and no menu may open. */
  const stop = (next: Event) => {
    if (isDragging) next.preventDefault();
  };

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', key, true);
  target.addEventListener('touchmove', stop, { passive: false });
  target.addEventListener('contextmenu', stop);
  if (isTouch) {
    hold = window.setTimeout(() => {
      begin();
      navigator.vibrate?.(8);
    }, holdMs);
  }
}
