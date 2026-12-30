'use client';
import { Popover as Base } from '@base-ui/react/popover';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import { usePortal } from '../../base/portal';
import './WorkspaceSwitcher.css';

export type Workspace = {
  id: string;
  name: string;
  /** Such as "Team plan, 12 people". */
  plan?: string;
  /** A logo. Without it, the first letter. */
  mark?: ReactNode;
};

export type WorkspaceSwitcherProps = {
  workspaces: Workspace[];
  current: string;
  onSwitch: (id: string) => void;
  onCreate?: () => void;
  /** From this many, a search field shows. */
  searchFrom?: number;
};

const Mark = ({ of }: { of: Workspace }) => (
  <span className="part-ws-mark" aria-hidden="true">
    {of.mark ?? of.name.slice(0, 1).toUpperCase()}
  </span>
);

/** The arrow keys walk the field and the buttons. */
const move = (event: KeyboardEvent<HTMLElement>) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>('input, button')];
  const at = all.indexOf(document.activeElement as HTMLElement);
  all[(at + step + all.length) % all.length]?.focus();
};

/** Goes in the `head` of the side menu. */
export function WorkspaceSwitcher({
  workspaces,
  current,
  onSwitch,
  onCreate,
  searchFrom = 7,
}: WorkspaceSwitcherProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const open = workspaces.find((each) => each.id === current) ?? workspaces[0];
  const found = workspaces.filter((each) =>
    each.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  if (!open) return null;
  return (
    <Base.Root
      open={isOpen}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch('');
      }}
    >
      <Base.Trigger className="part-box part-ws" aria-label={`Workspace: ${open.name}. Change`}>
        <Mark of={open} />
        <span>
          <strong>{open.name}</strong>
          {open.plan && <span>{open.plan}</span>}
        </span>
        <Icon name="sort" />
      </Base.Trigger>
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" align="start" sideOffset={6}>
          <Base.Popup className="part-box part-popup part-ws-popup" onKeyDown={move}>
            {workspaces.length >= searchFrom && (
              <input
                aria-label="Search workspaces"
                placeholder="Search workspaces"
                autoComplete="off"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            )}
            <ul aria-label="Workspaces">
              {found.map((each) => (
                <li key={each.id}>
                  <button
                    type="button"
                    className="part-item"
                    aria-current={each.id === current || undefined}
                    onClick={() => {
                      setOpen(false);
                      if (each.id !== current) onSwitch(each.id);
                    }}
                  >
                    <Mark of={each} />
                    <span>
                      <strong>{each.name}</strong>
                      {each.plan && <span>{each.plan}</span>}
                    </span>
                    {each.id === current && <Icon name="check" />}
                  </button>
                </li>
              ))}
            </ul>
            {found.length === 0 && <p>No workspace has that name.</p>}
            {onCreate && (
              <button
                type="button"
                className="part-item part-ws-new"
                onClick={() => {
                  setOpen(false);
                  onCreate();
                }}
              >
                <Icon name="add" />
                Create workspace
              </button>
            )}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
