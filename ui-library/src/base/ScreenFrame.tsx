'use client';
import { useRef, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../components/app-frame/AppFrame';
import './base.css';
import { useKeyboardRoom } from './frame';
import './ScreenFrame.css';

/** A page that scrolls by itself: inside the app's side menu when there is one, else alone. */
export function ScreenFrame({
  menu,
  width = 'wide',
  children,
}: {
  menu?: AppFrameProps['menu'] | undefined;
  /** How far the page stretches. */
  width?: 'narrow' | 'normal' | 'wide' | undefined;
  children: ReactNode;
}) {
  const alone = useRef<HTMLElement>(null);
  useKeyboardRoom(alone);
  const page = (
    <div className="part-box part-screen" data-width={width}>
      {children}
    </div>
  );
  return menu ? (
    <AppFrame menu={menu}>{page}</AppFrame>
  ) : (
    <main ref={alone} className="part-box part-screen-alone">
      {page}
    </main>
  );
}
