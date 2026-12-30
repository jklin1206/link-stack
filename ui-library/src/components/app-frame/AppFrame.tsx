'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../base/Controls';
import { Drawer } from '../drawer/Drawer';
import { goesTo, InFrame, SkipLink, useKeyboardRoom, useTitleFocus } from '../../base/frame';
import { IconButton } from '../icon-button/IconButton';
import { SideMenu, type SideMenuProps } from '../side-menu/SideMenu';
import { TabBar } from '../tab-bar/TabBar';
import './AppFrame.css';

export type AppFrameProps = {
  menu: SideMenuProps;
  /** The page. It scrolls by itself. */
  children: ReactNode;
  /** Beside the page, such as the agent. On a small screen a button in the bar shows it. */
  aside?: ReactNode;
  /** The word on that button. */
  asideLabel?: string;
  /**
   * On a small screen these places of the menu stand in a bar at the bottom, and "More" opens the
   * rest. Give up to four ids, in order.
   */
  tabs?: string[];
  /**
   * The page inside a place, such as its address: a list and each of its items are pages. A new one
   * gives its title the focus, and going back brings the scroll and the pressed link again.
   */
  page?: string;
};

const mainOf = (frame: HTMLElement) => frame.querySelector('main');

/** Fills the box around it. For a whole app, give that box `height: 100dvh`. */
export function AppFrame({
  menu,
  children,
  aside,
  asideLabel = 'Agent',
  tabs,
  page,
}: AppFrameProps) {
  const [isOpen, setOpen] = useState(false);
  const [isBeside, setBeside] = useState(false);
  const all = menu.groups.flatMap((group) => group.items);
  const places = tabs
    ?.map((id) => all.find((item) => item.id === id))
    .filter((item) => item !== undefined);
  const hasMore = places !== undefined && places.length < all.length;
  const isElsewhere = !places?.some((item) => item.id === menu.current);
  // What needs the person now shows also from behind "More".
  const waiting = all
    .filter((item) => item.urgent && !places?.some((place) => place.id === item.id))
    .reduce((sum, item) => sum + (item.count ?? 0), 0);
  const box = useRef<HTMLDivElement>(null);
  useTitleFocus(box, menu.current, page, mainOf);
  const pageId = useId();
  useKeyboardRoom(box);
  const go = (id: string) => {
    goesTo(id);
    menu.onOpen(id);
  };
  return (
    <div ref={box} className="part-box part-app" data-tabs={places ? '' : undefined}>
      <SkipLink box={box} page={pageId} />
      <div className="part-app-grid" data-aside={aside ? (isBeside ? 'shown' : '') : undefined}>
        <div className="part-app-menu">
          <SideMenu {...menu} onOpen={go} />
        </div>
        <header className="part-app-bar">
          <Drawer
            side="bottom"
            title="Go to"
            open={isOpen}
            onOpenChange={setOpen}
            {...(!places && { trigger: <IconButton icon="menu" label="Open the menu" /> })}
          >
            <SideMenu
              {...menu}
              onOpen={(id) => {
                setOpen(false);
                go(id);
              }}
            />
          </Drawer>
          <strong>{menu.title}</strong>
          {aside && (
            <Button quiet onClick={() => setBeside(!isBeside)}>
              {isBeside ? 'Back to the page' : asideLabel}
            </Button>
          )}
        </header>
        <main id={pageId}>
          <InFrame value>{children}</InFrame>
        </main>
        {aside && <aside>{aside}</aside>}
        {places && (
          <div className="part-app-tabs">
            <TabBar
              label={`${menu.title} places`}
              current={hasMore && isElsewhere ? 'part-more' : menu.current}
              items={[
                ...places.map((item) => ({ ...item, icon: item.icon ?? ('file' as const) })),
                ...(hasMore
                  ? [
                      {
                        id: 'part-more',
                        label: 'More',
                        icon: 'menu' as const,
                        ...(waiting > 0 && { count: waiting, urgent: true }),
                      },
                    ]
                  : []),
              ]}
              onOpen={(id) => {
                if (id === 'part-more') return setOpen(true);
                setBeside(false);
                go(id);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
