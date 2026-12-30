'use client';
import { Popover } from '@base-ui/react/popover';
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { Icon } from './Controls';
import type { IconName } from './icons';
import { givesFocusBack } from './keyboard';
import './base.css';
import { usePortal } from './portal';
import { Tooltip } from '../components/tooltip/Tooltip';
import './PickMenu.css';

export type Pick = {
  id: string;
  label: string;
  icon?: IconName;
  /** A picture or a mark in place of the icon. */
  mark?: ReactNode;
  /** A quiet fact at the end, such as "3 open" or "Thu 9:00". */
  hint?: string;
  /** Other words people type for it. */
  words?: string;
  /** A heading above it, when it differs from the one before. */
  group?: string;
};

export type PickMenuProps = {
  /** What the person chooses, such as "Assign to". */
  label: string;
  trigger: ReactElement<Record<string, unknown>>;
  options: Pick[];
  chosen: readonly string[];
  onPick: (id: string) => void;
  /** Several can be chosen. The list stays open. */
  many?: boolean;
  /** Set false for a short list that needs no search. */
  search?: boolean;
  /** Offers the typed words as a new one. */
  onCreate?: ((text: string) => void) | undefined;
  /** Under the list, such as a field for another time. */
  foot?: ((close: () => void) => ReactNode) | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  align?: 'start' | 'center' | 'end';
  empty?: string;
  /** Where the focus goes on close when the trigger is gone. Without it, the nearest neighbor. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
};

/** The small list behind `AssignMenu`, `TagPicker`, `SnoozeMenu`, `StatusMenu` and `PriorityMenu`. */
export function PickMenu({
  label,
  trigger,
  options,
  chosen,
  onPick,
  many,
  search = true,
  onCreate,
  foot,
  open,
  onOpenChange,
  align = 'start',
  empty = 'Nothing found.',
  returnTo,
}: PickMenuProps) {
  const portal = usePortal();
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const shown = open ?? isOpen;
  // What had the focus when it opened, such as the text of a reply when a shortcut opened it.
  const opener = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const now = document.activeElement;
    if (shown) opener.current = now instanceof HTMLElement && now !== document.body ? now : null;
  }, [shown]);
  const box = useCallback(
    (popup: HTMLDivElement | null) => givesFocusBack(popup, returnTo),
    [returnTo],
  );
  const change = (next: boolean) => {
    if (next) {
      setQuery('');
      setAt(
        Math.max(
          0,
          options.findIndex((each) => chosen.includes(each.id)),
        ),
      );
    }
    setOpen(next);
    onOpenChange?.(next);
  };
  const words = query.trim().toLowerCase();
  const found = options.filter((each) =>
    `${each.label} ${each.words ?? ''}`.toLowerCase().includes(words),
  );
  const isNew =
    onCreate && words !== '' && !options.some((each) => each.label.toLowerCase() === words);
  const total = found.length + (isNew ? 1 : 0);
  const active = Math.min(at, Math.max(0, total - 1));
  const pick = (index: number) => {
    const option = found[index];
    if (option) onPick(option.id);
    else if (isNew) {
      onCreate(query.trim());
      setQuery('');
    } else return;
    if (!many) change(false);
  };
  const press = (event: React.KeyboardEvent) => {
    if ((event.target as Element).closest('.part-pick-foot')) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = (active + step + total) % Math.max(1, total);
      setAt(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' || (!search && event.key === ' ')) {
      event.preventDefault();
      pick(active);
    } else if (/^[1-9]$/.test(event.key) && query === '' && !event.metaKey && !event.ctrlKey) {
      if (Number(event.key) > found.length) return;
      event.preventDefault();
      pick(Number(event.key) - 1);
    }
  };
  const activeId = total ? `${id}-${active}` : undefined;

  return (
    <Popover.Root open={shown} onOpenChange={change}>
      <Popover.Trigger render={trigger} />
      <Popover.Portal container={portal}>
        <Popover.Positioner className="part-positioner" side="bottom" align={align} sideOffset={6}>
          <Popover.Popup
            ref={box}
            className="part-box part-popup part-pick"
            aria-label={label}
            // Escape goes back there. A press outside leaves the focus where the press put it.
            finalFocus={(by) =>
              by === 'keyboard' && opener.current?.isConnected ? opener.current : true
            }
          >
            {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- It passes keys to the list. */}
            <div onKeyDown={press}>
              {search && (
                <input
                  className="part-pick-search"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={id}
                  aria-activedescendant={activeId}
                  aria-label={label}
                  placeholder={`${label}…`}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setAt(0);
                  }}
                />
              )}
              <div
                id={id}
                className="part-pick-list"
                role="listbox"
                aria-label={label}
                aria-multiselectable={many}
                aria-activedescendant={search ? undefined : activeId}
                tabIndex={search ? -1 : 0}
              >
                {found.map((each, index) => (
                  <div key={each.id} role="presentation">
                    {each.group && each.group !== found[index - 1]?.group && (
                      <div className="part-group" role="presentation">
                        {each.group}
                      </div>
                    )}
                    {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- The list takes the keys. */}
                    <div
                      id={`${id}-${index}`}
                      className="part-item"
                      role="option"
                      aria-selected={chosen.includes(each.id)}
                      data-highlighted={index === active ? '' : undefined}
                      onPointerMove={() => setAt(index)}
                      onClick={() => pick(index)}
                    >
                      {each.mark ?? (each.icon && <Icon name={each.icon} />)}
                      <span className="part-pick-label">{each.label}</span>
                      <span className="part-last">
                        {each.hint && <span>{each.hint}</span>}
                        <span className="part-pick-check">
                          {chosen.includes(each.id) && <Icon name="check" />}
                        </span>
                        {index < 9 && query === '' && <kbd aria-hidden="true">{index + 1}</kbd>}
                      </span>
                    </div>
                  </div>
                ))}
                {isNew && (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- The list takes the keys.
                  <div
                    id={`${id}-${found.length}`}
                    className="part-item"
                    role="option"
                    aria-selected={false}
                    data-highlighted={active === found.length ? '' : undefined}
                    onPointerMove={() => setAt(found.length)}
                    onClick={() => pick(found.length)}
                  >
                    <Icon name="add" />
                    <span className="part-pick-label">Create “{query.trim()}”</span>
                  </div>
                )}
              </div>
              {total === 0 && <p className="part-pick-none">{empty}</p>}
              {foot && <div className="part-pick-foot">{foot(() => change(false))}</div>}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The quiet button that shows the value and opens a picker. */
export function PickButton({
  label,
  mark,
  icon,
  children,
  compact,
  ...rest
}: Omit<React.ComponentPropsWithRef<'button'>, 'className'> & {
  /** What it sets, for screen readers. */
  label: string;
  mark?: ReactNode;
  icon?: IconName | undefined;
  /** Only the mark or the icon shows. */
  compact?: boolean | undefined;
}) {
  return (
    <Tooltip text={label}>
      <button
        type="button"
        {...rest}
        className="part-box part-pick-button"
        data-compact={compact ? '' : undefined}
        aria-label={`${label}: ${typeof children === 'string' ? children : ''}`}
      >
        {mark ?? (icon && <Icon name={icon} />)}
        {!compact && <span>{children}</span>}
      </button>
    </Tooltip>
  );
}
