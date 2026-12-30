'use client';
import { useCallback, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { clientLook } from '../../base/clientLook';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import { goesTo, InFrame, SkipLink, useKeyboardRoom, useTitleFocus } from '../../base/frame';
import '../../base/keyboard';
import '../../base/base.css';
import { PortalContext, usePortal } from '../../base/portal';
import './PublicFrame.css';

export type PublicPlace = { id: string; label: string };
export type PublicFrameProps = {
  brand: {
    name: string;
    /** A logo of 28 px. Without it, the first letter on the brand color. */
    mark?: ReactNode;
  };
  /** Two to five. */
  places: PublicPlace[];
  current: string;
  onOpen: (id: string) => void;
  /** Such as a SearchField. On a phone it takes its own line. */
  search?: ReactNode;
  /** The right side, such as Notifications and a "Sign in" button. */
  actions?: ReactNode;
  children: ReactNode;
  /** How wide the page may be. `narrow` is for reading. */
  width?: 'narrow' | 'normal' | 'wide' | undefined;
  footer?:
    | {
        line?: string | undefined;
        links?: { label: string; href?: string; onPress?: () => void }[] | undefined;
      }
    | undefined;
  /** The company's color as six-digit hex. Leave it out when the whole app has it already. */
  accent?: string | undefined;
  /**
   * The page inside a place, such as its address: a list and each of its items are pages. A new one
   * gives its title the focus, and going back brings the scroll and the pressed link again.
   */
  page?: string | undefined;
};

/** The whole frame scrolls. */
const itself = (box: HTMLElement) => box;

/** The colors of the brand, for light and for dark. The CSS picks the pair that fits. */
const brandColors = (accent: string) => {
  const look = clientLook({ accent });
  return Object.fromEntries(
    (['light', 'dark'] as const).flatMap((theme) =>
      Object.entries(look[theme] ?? {}).map(([name, value]) => [
        name.replace('--part-', `--part-brand-${theme}-`),
        value,
      ]),
    ),
  ) as CSSProperties;
};

/** Fills the box around it and scrolls inside. For a whole site, give that box `height: 100dvh`. */
export function PublicFrame({
  brand,
  places,
  current,
  onOpen,
  search,
  actions,
  children,
  width = 'normal',
  footer,
  accent,
  page,
}: PublicFrameProps) {
  const outer = usePortal();
  // With its own color, popups must open inside the frame to have it too.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  useTitleFocus(frame, current, page, itself);
  const pageId = useId();
  useKeyboardRoom(frame);
  const attach = useCallback((element: HTMLDivElement | null) => {
    frame.current = element;
    setBox(element);
  }, []);
  const go = (id: string) => {
    goesTo(id);
    onOpen(id);
  };
  return (
    <div
      ref={attach}
      className="part-box part-public part-public-scroll"
      data-width={width}
      data-brand={accent ? '' : undefined}
      style={accent ? brandColors(accent) : undefined}
    >
      <PortalContext value={accent ? box : outer}>
        <SkipLink box={frame} page={pageId} />
        <header data-search={search ? '' : undefined}>
          <div className="part-public-column">
            <button type="button" className="part-public-brand" onClick={() => go(places[0]!.id)}>
              {brand.mark ?? <i aria-hidden="true">{[...brand.name][0]}</i>}
              <span>{brand.name}</span>
            </button>
            <nav aria-label="Main">
              <EdgeStrip ownKeys>
                <ul>
                  {places.map((place) => (
                    <li key={place.id}>
                      <button
                        type="button"
                        aria-current={place.id === current ? 'page' : undefined}
                        data-keep={place.label}
                        onClick={() => go(place.id)}
                      >
                        {place.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </EdgeStrip>
            </nav>
            {search && <div className="part-public-search">{search}</div>}
            {actions && <div className="part-public-actions">{actions}</div>}
          </div>
        </header>
        <main id={pageId} className="part-public-column">
          <InFrame value>{children}</InFrame>
        </main>
        {footer && (
          <footer>
            <div className="part-public-column">
              <span>{footer.line ?? brand.name}</span>
              {footer.links && (
                <ul>
                  {footer.links.map((link) => (
                    <li key={link.label}>
                      {link.href ? (
                        <a href={link.href}>{link.label}</a>
                      ) : (
                        <button type="button" onClick={link.onPress}>
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </footer>
        )}
      </PortalContext>
    </div>
  );
}
