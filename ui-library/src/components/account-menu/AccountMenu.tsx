'use client';
import { Avatar } from '../avatar/Avatar';
import { Icon } from '../../base/Controls';
import { Menu, type MenuEntry } from '../menu/Menu';
import './AccountMenu.css';

export type AccountMenuProps = {
  person: { name: string; src?: string };
  /** The workspaces of this person. One alone does not show in the menu. */
  workspaces: { id: string; name: string }[];
  /** The id of the open workspace. */
  current: string;
  onSwitch: (id: string) => void;
  /** The person's own pages, such as settings and light or dark. */
  items?: MenuEntry[];
  onSignOut: () => void;
};

/** Goes in the `foot` of the side menu. */
export function AccountMenu({
  person,
  workspaces,
  current,
  onSwitch,
  items = [],
  onSignOut,
}: AccountMenuProps) {
  const open = workspaces.find(({ id }) => id === current);
  return (
    <Menu
      side="top"
      trigger={
        <button type="button" className="part-box part-account">
          <Avatar {...person} />
          <span>
            <strong>{person.name}</strong>
            <span>{open?.name}</span>
          </span>
          <Icon name="sort" />
        </button>
      }
      items={[
        ...(workspaces.length > 1
          ? [
              {
                group: 'Workspaces',
                items: workspaces.map(({ id, name }) => ({
                  label: name,
                  checked: id === current,
                  onPress: () => {
                    if (id !== current) onSwitch(id);
                  },
                })),
              },
              'line' as const,
            ]
          : []),
        ...items,
        ...(items.length ? ['line' as const] : []),
        { label: 'Sign out', onPress: onSignOut },
      ]}
    />
  );
}
