'use client';
import type { MouseEvent, ReactNode } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import '../../base/keyboard';
import './SideMenu.css';

export type SideMenuItem = {
  id: string;
  label: string;
  icon?: IconName;
  /** How many wait for the person. Leave it out at zero. */
  count?: number;
  /** The count needs the person now. It turns red. */
  urgent?: boolean;
  /** A small dot: the agent works on it now. */
  busy?: boolean;
  /** A real address, so people can open it in a new tab. */
  href?: string;
};

export type SideMenuProps = {
  /** The app or the client. */
  title: string;
  groups: { name?: string; items: SideMenuItem[] }[];
  /** The id of the page on screen. */
  current?: string | undefined;
  onOpen: (id: string) => void;
  /** The logo beside the title: 24 px high, an `img` or an `svg`. */
  mark?: ReactNode;
  /** Takes the place of the title, such as `WorkspaceSwitcher`. */
  head?: ReactNode;
  /** Between the title and the groups: a search button or the one thing people start here, such as "New chat". */
  start?: ReactNode;
  /** Below the groups, such as `AccountMenu`. */
  foot?: ReactNode;
};

export function SideMenu({
  title,
  mark,
  head,
  start,
  groups,
  current,
  onOpen,
  foot,
}: SideMenuProps) {
  const open = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(id);
  };
  return (
    <nav className="part-box part-side-menu" aria-label={title}>
      {head ?? (
        <strong className="part-title">
          {mark}
          <span>{title}</span>
        </strong>
      )}
      {start && <div className="part-start">{start}</div>}
      <div className="part-groups">
        {groups.map((group, at) => (
          <div key={group.name ?? at}>
            {group.name && <p>{group.name}</p>}
            {group.items.map((item) => (
              <a
                key={item.id}
                href={item.href ?? `#${item.id}`}
                aria-current={item.id === current ? 'page' : undefined}
                onClick={(event) => open(event, item.id)}
              >
                {item.icon && <Icon name={item.icon} />}
                <span>{item.label}</span>
                {item.busy && <i role="img" aria-label="Working" />}
                {item.count !== undefined && (
                  <span className="part-count" data-urgent={item.urgent ? '' : undefined}>
                    {item.count}
                    {item.urgent && <span className="part-hidden"> urgent</span>}
                  </span>
                )}
              </a>
            ))}
          </div>
        ))}
      </div>
      {foot && (
        <div className="part-foot">{typeof foot === 'string' ? <span>{foot}</span> : foot}</div>
      )}
    </nav>
  );
}
