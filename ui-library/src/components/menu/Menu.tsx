'use client';
import { Menu as Base } from '@base-ui/react/menu';
import { useState, type ReactElement } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import { usePortal } from '../../base/portal';
import { format } from '../format/format';
import { givesFocusBack } from '../../base/keyboard';
import './Menu.css';

export type MenuItem = {
  label: string;
  icon?: IconName;
  /** The keys that do the same, such as "⌘D". The app must listen for them. */
  keys?: string;
  /** For delete and other steps back that cost something. Put it last. */
  danger?: boolean;
  disabled?: boolean;
  /** Why it does not work now. It turns the entry off, and stands under its name. */
  reason?: string | undefined;
  /** Shows a check. */
  checked?: boolean;
  /** Several can have a check. The menu stays open until the person closes it. */
  many?: boolean;
  /** How many things it stands for. */
  count?: number;
  onPress: () => void;
};
/** An action, a line between groups, a titled group, or a menu inside the menu. */
export type MenuEntry =
  | MenuItem
  | 'line'
  | { group: string; items: MenuItem[] }
  | { label: string; icon?: IconName; items: MenuEntry[] };

export type MenuProps = {
  /** The button that opens it. */
  trigger: ReactElement<Record<string, unknown>>;
  items: MenuEntry[];
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  onOpenChange?: (open: boolean) => void;
  /** The button stays in reach, and opens nothing for now. */
  off?: boolean | undefined;
};

function Words({ entry: { label, reason } }: { entry: MenuItem }) {
  if (reason === undefined) return label;
  return (
    <span className="part-words">
      {label}
      <small>{reason}</small>
    </span>
  );
}

function Last({ entry: { checked, count, keys } }: { entry: MenuItem }) {
  if (!checked && count === undefined && !keys) return null;
  return (
    <span className="part-last">
      {(count === undefined ? undefined : format.count(count)) ?? (checked ? undefined : keys)}
      {checked && <Icon name="check" />}
    </span>
  );
}

function Entry({ entry }: { entry: MenuEntry }) {
  const portal = usePortal();
  if (entry === 'line') return <Base.Separator className="part-rule" />;
  if ('group' in entry) {
    return (
      <Base.Group>
        <Base.GroupLabel className="part-group">{entry.group}</Base.GroupLabel>
        <MenuEntries items={entry.items} />
      </Base.Group>
    );
  }
  if ('items' in entry) {
    return (
      <Base.SubmenuRoot>
        <Base.SubmenuTrigger className="part-item">
          {entry.icon && <Icon name={entry.icon} />}
          {entry.label}
          <span className="part-last">
            <Icon name="right" />
          </span>
        </Base.SubmenuTrigger>
        <Base.Portal container={portal}>
          <Base.Positioner className="part-positioner" sideOffset={4} alignOffset={-5}>
            <Base.Popup className="part-box part-popup">
              <MenuEntries items={entry.items} />
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.SubmenuRoot>
    );
  }
  const isOff = entry.disabled || entry.reason !== undefined;
  const hasReason = entry.reason === undefined ? undefined : '';
  if (entry.many) {
    return (
      <Base.CheckboxItem
        className="part-item"
        disabled={isOff}
        data-reason={hasReason}
        checked={entry.checked ?? false}
        onCheckedChange={entry.onPress}
      >
        {entry.icon && <Icon name={entry.icon} />}
        <Words entry={entry} />
        <Last entry={entry} />
      </Base.CheckboxItem>
    );
  }
  return (
    <Base.Item
      className="part-item"
      disabled={isOff}
      data-reason={hasReason}
      data-danger={entry.danger ? '' : undefined}
      aria-current={entry.checked || undefined}
      onClick={entry.onPress}
    >
      {entry.icon && <Icon name={entry.icon} />}
      <Words entry={entry} />
      <Last entry={entry} />
    </Base.Item>
  );
}

export function MenuEntries({ items }: { items: MenuEntry[] }) {
  return items.map((entry, at) => (
    <Entry
      key={entry === 'line' ? `line ${at}` : 'group' in entry ? entry.group : entry.label}
      entry={entry}
    />
  ));
}

export function Menu({
  trigger,
  items,
  side = 'bottom',
  align = 'start',
  onOpenChange,
  off,
}: MenuProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  return (
    <Base.Root
      modal={false}
      open={isOpen && !off}
      onOpenChange={(open) => {
        if (off) return;
        setOpen(open);
        onOpenChange?.(open);
      }}
    >
      <Base.Trigger render={trigger} />
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" side={side} align={align} sideOffset={6}>
          <Base.Popup
            ref={givesFocusBack}
            className="part-box part-popup"
            style={{ minWidth: 180 }}
          >
            <MenuEntries items={items} />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
