'use client';
import { Dialog as Base } from '@base-ui/react/dialog';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { givesFocusBack, layers } from '../../base/keyboard';
import { curves, durations, move, skipsMotion } from '../../base/motion';
import { usePortal } from '../../base/portal';
import './PictureViewer.css';

export type ViewerPicture = {
  id: string;
  src: string;
  /** What the picture shows, when the title does not say it. */
  alt?: string;
  title: string;
  /** One quiet fact, such as who made it. */
  line?: string;
};

export type PictureViewerProps = {
  /** All that people can go through, in the order of the page. */
  pictures: ViewerPicture[];
  /** The id of the picture on screen. Without it, the viewer is closed. */
  open: string | undefined;
  /** A press on another picture or an arrow gives its id. Closing gives nothing. */
  onOpen: (id: string | undefined) => void;
  /** One quiet button at the top, for the picture on screen. */
  actions?: (picture: ViewerPicture) => ReactNode;
  /** Where the focus goes on close when what opened it is gone. Without it, the nearest neighbor. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
};

const swipeFrom = 48;
const slideBy = 24;
const nearIs = 2;
const shrinkMs = 200;

/** How the picture stands when it covers its place on the page, such as that of a `PictureCard`. */
const onPage = (image: HTMLElement, id: string) => {
  const place = document.querySelector(`[data-part-picture="${CSS.escape(id)}"]`);
  const was = place?.getBoundingClientRect();
  const is = image.getBoundingClientRect();
  if (!was?.width || !is.width || was.bottom < 0 || was.top > innerHeight) return;
  const size = Math.max(was.width / is.width, was.height / is.height);
  const cut = { right: is.width - was.width / size, bottom: is.height - was.height / size };
  return {
    transform: `translate(${was.left - is.left}px, ${was.top - is.top}px) scale(${size})`,
    clipPath: `inset(0 ${cut.right}px ${cut.bottom}px 0 round ${16 / size}px)`,
  };
};
const bringIntoView = (small: HTMLElement | null) =>
  small?.scrollIntoView({ block: 'nearest', inline: 'center' });
const atRest = { transform: 'none', clipPath: 'inset(0 0 0 0 round 12px)' };

export function PictureViewer({ pictures, open, onOpen, actions, returnTo }: PictureViewerProps) {
  const portal = usePortal();
  const [last, setLast] = useState(open);
  if (open !== undefined && open !== last) setLast(open);
  const found = pictures.findIndex(({ id }) => id === (open ?? last));
  const at = Math.max(0, found);
  const picture = pictures[at];
  const [near, setNear] = useState<{ x: number; y: number; width: number }>();
  const [broken, setBroken] = useState<string>();
  const [shownId, setShownId] = useState(open);
  if (shownId !== open) {
    setShownId(open);
    setBroken(undefined);
    if (open !== undefined) setNear(undefined);
  }

  const image = useRef<HTMLImageElement>(null);
  const zoom = useRef<HTMLButtonElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number }>(undefined);
  const swiped = useRef(false);
  const hasFocus = useRef(false);
  /** Which picture has taken its place on screen. */
  const settled = useRef<number>(undefined);
  const box = useCallback(
    (popup: HTMLDivElement | null) => {
      const giveBack = givesFocusBack(popup, returnTo);
      return () => {
        settled.current = undefined;
        hasFocus.current = false;
        giveBack?.();
      };
    },
    [returnTo],
  );

  const go = (by: number) => {
    const next = pictures[at + by];
    if (next) onOpen(next.id);
  };
  const show = (shown: HTMLImageElement) => {
    const before = settled.current;
    settled.current = at;
    if (before !== undefined) {
      if (before !== at) move(shown, { x: before < at ? slideBy : -slideBy }, durations.enter);
      return;
    }
    const from = picture && onPage(shown, picture.id);
    if (from && !skipsMotion()) {
      shown.animate([from, atRest], { duration: durations.move, easing: curves.enter });
    }
  };
  const close = () => {
    const shown = image.current;
    const to = shown && picture && !near && onPage(shown, picture.id);
    if (to && !skipsMotion()) {
      shown.animate([{}, to], { duration: shrinkMs, easing: curves.move, fill: 'forwards' });
    }
    onOpen(undefined);
  };

  useLayoutEffect(() => {
    const around = hold.current;
    if (!near || !around) return;
    around.scrollLeft = near.x * around.scrollWidth - around.clientWidth / 2;
    around.scrollTop = near.y * around.scrollHeight - around.clientHeight / 2;
  }, [near]);

  const isOpen = open !== undefined && found >= 0;
  useEffect(() => {
    if (!isOpen || near) return;
    const turn = (event: KeyboardEvent) => {
      const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const layer = event.target instanceof Element && event.target.closest(layers);
      const isAbove = hasFocus.current && layer && !layer.contains(hold.current);
      if (!by || isAbove) return;
      event.preventDefault();
      go(by);
    };
    window.addEventListener('keydown', turn);
    return () => window.removeEventListener('keydown', turn);
  });

  if (!picture) return null;
  return (
    <Base.Root
      open={isOpen}
      onOpenChange={(next, details) => {
        if (next) return;
        if (near && details.reason === 'escape-key') {
          details.cancel();
          return setNear(undefined);
        }
        close();
      }}
    >
      <Base.Portal container={portal}>
        <Base.Popup
          ref={box}
          initialFocus={zoom}
          className="part-box part-viewer"
          data-part-theme="dark"
          onFocus={() => {
            hasFocus.current = true;
          }}
        >
          <header>
            <div>
              <Base.Title>{picture.title}</Base.Title>
              {picture.line && <p>{picture.line}</p>}
            </div>
            {pictures.length > 1 && (
              <span className="part-count" aria-live="polite">
                {format.count(at + 1)} of {format.count(pictures.length)}
              </span>
            )}
            {actions?.(picture)}
            <Base.Close render={<IconButton icon="cross" label="Close" />} />
          </header>
          <div
            className="part-stage"
            onPointerDown={(event) => {
              swiped.current = false;
              press.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={(event) => {
              const from = press.current;
              press.current = undefined;
              if (!from || near || event.pointerType === 'mouse') return;
              const x = event.clientX - from.x;
              if (Math.abs(x) < swipeFrom || Math.abs(x) < Math.abs(event.clientY - from.y) * 1.5) {
                return;
              }
              swiped.current = true;
              go(x < 0 ? 1 : -1);
            }}
          >
            <div ref={hold} className="part-hold" data-near={near ? '' : undefined}>
              {broken === picture.src ? (
                <p role="alert">This picture did not load</p>
              ) : (
                <button
                  ref={zoom}
                  type="button"
                  aria-label={near ? 'Zoom out' : 'Zoom in'}
                  onClick={(event) => {
                    const byKey = event.detail === 0;
                    if (swiped.current && !byKey) return;
                    if (near) return setNear(undefined);
                    const shown = image.current!;
                    if (!byKey && event.target !== shown) return close();
                    const { left, top, width, height } = shown.getBoundingClientRect();
                    setNear({
                      x: byKey ? 0.5 : (event.clientX - left) / width,
                      y: byKey ? 0.5 : (event.clientY - top) / height,
                      width: width * nearIs,
                    });
                  }}
                >
                  <img
                    key={picture.id}
                    ref={image}
                    src={picture.src}
                    alt={picture.alt ?? picture.title}
                    draggable={false}
                    style={near && { width: near.width }}
                    onLoad={(event) => show(event.currentTarget)}
                    onError={() => setBroken(picture.src)}
                  />
                </button>
              )}
            </div>
            {pictures.length > 1 && !near && (
              <>
                <span className="part-arrow">
                  <IconButton
                    icon="left"
                    label="Previous"
                    stays
                    disabled={at === 0}
                    onClick={() => go(-1)}
                  />
                </span>
                <span className="part-arrow" data-next="">
                  <IconButton
                    icon="right"
                    label="Next"
                    stays
                    disabled={at === pictures.length - 1}
                    onClick={() => go(1)}
                  />
                </span>
              </>
            )}
          </div>
          <div className="part-strip" data-part-clear="">
            {pictures.length > 1 &&
              pictures.map((each) => (
                <button
                  key={each.id}
                  ref={each === picture ? bringIntoView : undefined}
                  type="button"
                  aria-label={each.title}
                  aria-current={each === picture ? 'true' : undefined}
                  onClick={() => onOpen(each.id)}
                >
                  <img src={each.src} alt="" />
                </button>
              ))}
          </div>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
