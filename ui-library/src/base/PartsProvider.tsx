'use client';
import { Tooltip } from '@base-ui/react/tooltip';
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import type { Look } from './clientLook';
import { PortalContext } from './portal';
import './base.css';

export type Theme = 'light' | 'dark' | 'system';
export type PartsProviderProps = {
  /** Get it from `clientLook`. Without it, the parts use the library's own look. */
  look?: Look;
  theme?: Theme;
  children: ReactNode;
};

const darkQuery = '(prefers-color-scheme: dark)';
const watchDark = (changed: () => void) => {
  const query = window.matchMedia(darkQuery);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** Wrap the app in it once. Menus and dialogs render inside it. */
export function PartsProvider({ look, theme = 'light', children }: PartsProviderProps) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const systemIsDark = useSyncExternalStore(
    watchDark,
    () => window.matchMedia(darkQuery).matches,
    () => false,
  );
  const shown = theme === 'system' ? (systemIsDark ? 'dark' : 'light') : theme;
  const style = { display: 'contents', ...look?.base, ...look?.[shown] } as CSSProperties;
  return (
    <div ref={setBox} data-part-theme={shown} style={style}>
      <PortalContext value={box}>
        {/* After the first tooltip, its neighbors show at once. */}
        <Tooltip.Provider timeout={300}>{children}</Tooltip.Provider>
      </PortalContext>
    </div>
  );
}
