'use client';
import { ContextMenu as Base } from '@base-ui/react/context-menu';
import type { ReactNode } from 'react';
import { givesFocusBack } from '../../base/keyboard';
import '../../base/base.css';
import { MenuEntries, type MenuEntry, type MenuItem } from '../menu/Menu';
import { usePortal } from '../../base/portal';

export type ContextMenuProps = {
  /** The same actions as the visible menu button of this thing. Keys and disabled ones are left out. */
  items: MenuEntry[];
  /** The area that takes the right click or the long press. */
  children: ReactNode;
};

const fitting = (items: MenuEntry[]): MenuEntry[] =>
  items.flatMap((entry): MenuEntry[] => {
    if (entry === 'line') return [entry];
    if ('group' in entry) {
      const own = fitting(entry.items) as MenuItem[];
      return own.length ? [{ ...entry, items: own }] : [];
    }
    if ('items' in entry) {
      const own = fitting(entry.items);
      return own.length ? [{ ...entry, items: own }] : [];
    }
    const { keys: _, ...item } = entry;
    return item.disabled || item.reason !== undefined ? [] : [item];
  });
const withoutLooseLines = (items: MenuEntry[]) =>
  items.filter(
    (entry, at) =>
      entry !== 'line' || (at > 0 && at < items.length - 1 && items[at - 1] !== 'line'),
  );

export function ContextMenu({ items, children }: ContextMenuProps) {
  const portal = usePortal();
  return (
    <Base.Root>
      <Base.Trigger>{children}</Base.Trigger>
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner">
          <Base.Popup
            ref={givesFocusBack}
            className="part-box part-popup"
            data-often=""
            style={{ minWidth: 180 }}
          >
            <MenuEntries items={withoutLooseLines(fitting(items))} />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
