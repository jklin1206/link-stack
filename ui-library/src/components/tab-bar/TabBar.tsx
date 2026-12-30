'use client';
import type { MouseEvent } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import '../../base/base.css';
import '../../base/keyboard';
import './TabBar.css';

export type TabBarItem = {
  id: string;
  /** One short word. */
  label: string;
  icon: IconName;
  /** How many wait for the person. Leave it out at zero. */
  count?: number;
  /** The count needs the person now. It turns red. */
  urgent?: boolean;
  href?: string;
};

export type TabBarProps = {
  /** Three to five places. */
  items: TabBarItem[];
  current?: string | undefined;
  onOpen: (id: string) => void;
  label?: string;
};

export function TabBar({ items, current, onOpen, label = 'Places' }: TabBarProps) {
  const open = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(id);
  };
  return (
    <nav className="part-box part-tab-bar" aria-label={label}>
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href ?? `#${item.id}`}
          aria-current={item.id === current ? 'page' : undefined}
          onClick={(event) => open(event, item.id)}
        >
          <span className="part-mark">
            <Icon name={item.icon} />
            {Boolean(item.count) && (
              <b data-urgent={item.urgent ? '' : undefined}>
                {item.count! > 99 ? '99+' : item.count}
                <span className="part-hidden">{item.urgent ? ' waiting, urgent' : ' waiting'}</span>
              </b>
            )}
          </span>
          <span className="part-name">{item.label}</span>
        </a>
      ))}
    </nav>
  );
}
