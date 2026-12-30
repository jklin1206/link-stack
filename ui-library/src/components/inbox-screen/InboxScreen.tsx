'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Avatar } from '../avatar/Avatar';
import { BulkBar } from '../bulk-bar/BulkBar';
import { Button, Icon } from '../../base/Controls';
import { Drawer } from '../drawer/Drawer';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import { Menu } from '../menu/Menu';
import { PriorityMark, type Priority } from '../priority-mark/PriorityMark';
import { ShortcutsDialog } from '../shortcuts-dialog/ShortcutsDialog';
import { skipsMotion } from '../../base/motion';
import { Skeleton } from '../skeleton/Skeleton';
import { Swap, Waiting } from '../swap/Swap';
import { useHeld } from '../../base/useSettled';
import './InboxScreen.css';

export type InboxItem = {
  id: string;
  from: string;
  agent?: boolean;
  /** The sender's picture. */
  src?: string;
  subject: string;
  /** The first words, or what the agent found. */
  line: string;
  time: string;
  unread?: boolean;
  priority?: Priority;
  assignee?: { name: string; src?: string } | undefined;
  /** How long they wait against the promise, such as "3 h left" or "2 h late". */
  waiting?: { text: string; late?: boolean; soon?: boolean } | undefined;
};

export type InboxView = { id: string; label: string; count?: number; icon?: IconName };

export type InboxScreenProps = {
  menu: AppFrameProps['menu'];
  title?: string;
  items: InboxItem[];
  /** The open item. Without one, a phone shows the list. */
  current?: string | undefined;
  onOpen: (id: string | undefined) => void;
  /** The open item: a `Thread`, or any text and suggestion. */
  children?: ReactNode;
  /** False while the open item loads. What was open stays until then. */
  ready?: boolean;
  /** Stays under the conversation, such as a `ReplyBox`. */
  reply?: ReactNode;
  /** What acts on the open item, such as `AssignMenu` and `StatusMenu`. */
  tools?: ReactNode;
  /** About the person, such as a `PersonPanel`. It stands beside, or in a drawer on a small screen. */
  panel?: ReactNode;
  panelLabel?: string;
  /** Lists such as "Mine" and "Unassigned". They stand in the menu and above the list. */
  views?: InboxView[];
  view?: string;
  onView?: (id: string) => void;
  search?: { value: string; onChange: (value: string) => void; placeholder?: string };
  /** What to do with several. With it, items can be chosen. */
  bulk?: { label: string; icon?: IconName; onPress: (ids: string[]) => void | Promise<void> }[];
  /** For the E key: the item is dealt with. The next one opens. */
  onDone?: (id: string) => void;
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
  /** Set it when a search or a filter hides everything. */
  onClearFilters?: (() => void) | undefined;
  empty?: { title: string; line?: string };
  /** Set false when the app has its own keys. */
  shortcuts?: boolean;
};

const wideAt = 1040;
const phoneUnder = 700;
const rowOf = (inbox: Element | null, id: string) =>
  inbox?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);

const keys = [
  {
    name: 'List',
    shortcuts: [
      { keys: ['J'], label: 'Next' },
      { keys: ['K'], label: 'Previous' },
      { keys: ['↵'], label: 'Open' },
      { keys: ['X'], label: 'Choose' },
      { keys: ['E'], label: 'Done' },
    ],
  },
  {
    name: 'Conversation',
    shortcuts: [
      { keys: ['R'], label: 'Reply' },
      { keys: ['N'], label: 'Internal note' },
      { keys: ['⌘', '↵'], label: 'Send' },
      { keys: ['Esc'], label: 'Leave' },
      { keys: ['?'], label: 'This list' },
    ],
  },
];

export function InboxScreen({
  menu,
  title = 'Inbox',
  items: given,
  current,
  onOpen,
  children,
  ready = true,
  reply,
  tools,
  panel,
  panelLabel = 'Customer',
  views,
  view,
  onView,
  search,
  bulk,
  onDone,
  loading,
  problem,
  onRetry,
  onClearFilters,
  empty = { title: 'Nothing left to answer', line: 'New messages show here as they come in.' },
  shortcuts = true,
}: InboxScreenProps) {
  const held = useHeld(given, current, `${view} ${search?.value}`);
  const items = held.items;
  const item = items.find((each) => each.id === current);
  const root = useRef<HTMLDivElement>(null);
  const [isWide, setWide] = useState(true);
  const [isPhone, setPhone] = useState(false);
  // Moving with J and K keeps the focus in the list.
  const [keyed, setKeyed] = useState<string>();
  // On a phone the list stays until the conversation is ready.
  const [last, setLast] = useState(current);
  if (ready && last !== current) setLast(current);
  const opened = ready ? current : last;
  const [isPanelShown, setPanelShown] = useState(true);
  const [isDrawer, setDrawer] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [cursor, setCursor] = useState<string>();
  const chosen = picked.filter((id) => items.some((each) => each.id === id));
  const here = views?.find((each) => each.id === view);
  const heading = here?.label ?? title;
  const toggle = (id: string) =>
    setPicked((old) => (old.includes(id) ? old.filter((each) => each !== id) : [...old, id]));

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const sizes = new ResizeObserver(([entry]) => {
      setWide(entry!.contentRect.width >= wideAt);
      setPhone(entry!.contentRect.width < phoneUnder);
    });
    sizes.observe(el);
    return () => sizes.disconnect();
  }, []);

  const before = useRef(current);
  useLayoutEffect(() => {
    const el = root.current!;
    const was = before.current;
    before.current = current;
    if (was === current) return;
    const rows = el.querySelector<HTMLElement>('.part-inbox-rows')!;
    const row = current === undefined ? undefined : rowOf(el, current);
    if (row) {
      // Only the list scrolls, not the page around it.
      const [at, box] = [row.getBoundingClientRect(), rows.getBoundingClientRect()];
      if (at.top < box.top) rows.scrollTop += at.top - box.top;
      else if (at.bottom > box.bottom) rows.scrollTop += at.bottom - box.bottom;
    }
    if (current !== undefined || was === undefined || el.clientWidth >= phoneUnder) return;
    // Back on a phone: the list comes from the left.
    if (document.documentElement.hasAttribute('data-part-keyboard')) {
      rowOf(el, was)?.focus({ preventScroll: true });
    }
    if (skipsMotion()) return;
    el.querySelector('.part-inbox-list')!.animate(
      [
        { opacity: 0.2, transform: 'translateX(-24px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    );
  }, [current]);

  /** A final decision: the item goes, and the next one opens. */
  const finish = (id: string) => {
    const at = items.findIndex((each) => each.id === id);
    const next = items[at + 1] ?? items[at - 1];
    held.drop(id);
    onDone!(id);
    setKeyed(undefined);
    setCursor(next?.id);
    onOpen(next?.id);
  };

  const press = useRef<(event: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    press.current = (event) => {
      const el = root.current;
      const target = event.target as Element;
      if (!shortcuts || !el?.checkVisibility() || el.closest('[inert]')) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (target.closest('input:not([type=checkbox]), textarea, select, [contenteditable]')) return;
      if (target.closest('[role=dialog], [role=menu], [role=listbox]')) return;
      const at = items.findIndex((each) => each.id === (cursor ?? current));
      const key = event.key.toLowerCase();
      if (key === 'j' || key === 'k') {
        const next = items[Math.max(0, Math.min(items.length - 1, at + (key === 'j' ? 1 : -1)))];
        if (!next) return;
        event.preventDefault();
        setCursor(next.id);
        const row = rowOf(el, next.id);
        // With two sides, moving opens. On a phone the list stays.
        if (el.clientWidth >= phoneUnder) {
          setKeyed(next.id);
          onOpen(next.id);
        }
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: 'nearest' });
      } else if (key === 'enter' && !target.closest('button, a') && cursor) {
        event.preventDefault();
        onOpen(cursor);
      } else if (key === 'x' && bulk && (cursor ?? current)) {
        event.preventDefault();
        toggle((cursor ?? current)!);
      } else if (key === 'e' && onDone && current) {
        event.preventDefault();
        finish(current);
      } else if (key === 'r' || key === 'n') {
        const mode = el.querySelector<HTMLElement>(
          `[data-reply-mode="${key === 'r' ? 'reply' : 'note'}"]`,
        );
        if (!mode) return;
        event.preventDefault();
        mode.closest<HTMLElement>('.part-reply')?.querySelector('textarea')?.focus();
        mode.click();
      } else if (key === 'escape') {
        if (chosen.length) setPicked([]);
        else if (el.clientWidth < phoneUnder && current) onOpen(undefined);
      }
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press.current?.(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const full: AppFrameProps['menu'] =
    views && onView
      ? {
          ...menu,
          current: view ?? menu.current,
          groups: [
            ...menu.groups,
            {
              name: 'Views',
              items: views.map((each) => ({
                id: each.id,
                label: each.label,
                icon: each.icon ?? 'inbox',
                ...(each.count !== undefined && { count: each.count }),
              })),
            },
          ],
          onOpen: (id) => (views.some((each) => each.id === id) ? onView(id) : menu.onOpen(id)),
        }
      : menu;

  const isBeside = panel !== undefined && item !== undefined && isWide && isPanelShown;

  return (
    <AppFrame menu={full}>
      <div
        ref={root}
        className="part-inbox"
        data-open={opened !== undefined && (item || !ready) ? '' : undefined}
        data-panel={isBeside ? '' : undefined}
      >
        <div className="part-inbox-list">
          <div className="part-inbox-top">
            <h1>
              {views && onView ? (
                <Menu
                  items={views.map((each) => ({
                    label: each.label,
                    checked: each.id === view,
                    ...(each.count !== undefined && { count: each.count }),
                    onPress: () => onView(each.id),
                  }))}
                  trigger={
                    <button type="button" className="part-inbox-view">
                      {heading}
                      <Icon name="down" />
                    </button>
                  }
                />
              ) : (
                heading
              )}
            </h1>
            {!loading && !problem && items.length > 0 && (
              <span className="part-inbox-count">{format.count(items.length)}</span>
            )}
            {shortcuts && (
              <span className="part-inbox-keys">
                <ShortcutsButton />
              </span>
            )}
          </div>
          {search && (
            <label className="part-inbox-search">
              <Icon name="search" />
              <input
                type="search"
                aria-label={search.placeholder ?? 'Search conversations'}
                placeholder={search.placeholder ?? 'Search conversations'}
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && search.value) search.onChange('');
                }}
              />
            </label>
          )}
          {(loading && items.length > 0) || (isPhone && !ready && last === undefined) ? (
            <Waiting />
          ) : null}
          <div className="part-inbox-rows" data-choosing={chosen.length ? '' : undefined}>
            {loading && !items.length ? (
              <div className="part-late">
                <Skeleton shape="rows" count={6} label="Loading conversations" />
              </div>
            ) : problem ? (
              <EmptyState icon="warning" title="The inbox did not load" line={problem}>
                {onRetry && (
                  <Button quiet icon="retry" onClick={onRetry}>
                    Try again
                  </Button>
                )}
              </EmptyState>
            ) : items.length === 0 ? (
              onClearFilters ? (
                <EmptyState icon="search" title="No conversation matches">
                  <Button quiet onClick={onClearFilters}>
                    Clear the search
                  </Button>
                </EmptyState>
              ) : (
                <div className="part-inbox-done">
                  <EmptyState
                    icon="check"
                    title={empty.title}
                    {...(empty.line && { line: empty.line })}
                  />
                </div>
              )
            ) : (
              <ul aria-label={heading}>
                {items.map((each) => (
                  <li
                    key={each.id}
                    data-chosen={chosen.includes(each.id) ? '' : undefined}
                    data-current={each.id === current ? '' : undefined}
                  >
                    <span className="part-inbox-lead">
                      <Avatar
                        name={each.from}
                        {...(each.src && { src: each.src })}
                        {...(each.agent && { agent: true })}
                      />
                      {bulk && (
                        <input
                          type="checkbox"
                          aria-label={`Choose ${each.from}: ${each.subject}`}
                          checked={chosen.includes(each.id)}
                          onChange={() => toggle(each.id)}
                        />
                      )}
                    </span>
                    <button
                      type="button"
                      data-row={each.id}
                      data-unread={each.unread ? '' : undefined}
                      aria-current={each.id === current || undefined}
                      onClick={() => {
                        setKeyed(undefined);
                        setCursor(each.id);
                        onOpen(each.id);
                      }}
                    >
                      <span className="part-from">
                        <strong>{each.from}</strong>
                        <span className="part-inbox-time">{each.time}</span>
                      </span>
                      <span className="part-subject">
                        {each.unread && <span className="part-hidden">Not read. </span>}
                        <span>{each.subject}</span>
                        {each.unread && <i aria-hidden="true" />}
                      </span>
                      <span className="part-line">{each.line}</span>
                      {(each.priority || each.waiting || each.assignee) && (
                        <span className="part-inbox-facts">
                          {each.priority && each.priority !== 'normal' && (
                            <PriorityMark priority={each.priority} />
                          )}
                          {each.waiting && (
                            <span
                              className="part-inbox-wait"
                              data-tone={
                                each.waiting.late ? 'bad' : each.waiting.soon ? 'you' : undefined
                              }
                            >
                              <Icon name="clock" />
                              {each.waiting.text}
                            </span>
                          )}
                          {each.assignee && (
                            <span className="part-inbox-owner">
                              <Avatar
                                name={each.assignee.name}
                                size="small"
                                {...(each.assignee.src && { src: each.assignee.src })}
                              />
                              <span className="part-hidden">Assigned to {each.assignee.name}</span>
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {bulk && (
              <BulkBar
                count={chosen.length}
                onClear={() => setPicked([])}
                {...(chosen.length < items.length && {
                  all: {
                    total: items.length,
                    onChoose: () => setPicked(items.map(({ id }) => id)),
                  },
                })}
                actions={bulk.map((action) => ({
                  label: action.label,
                  quiet: true,
                  ...(action.icon && { icon: action.icon }),
                  onPress: async () => {
                    await action.onPress(chosen);
                    setPicked([]);
                  },
                }))}
              />
            )}
          </div>
        </div>
        <article aria-label={item?.subject ?? 'No conversation open'}>
          <Swap
            place={item?.id ?? ''}
            ready={ready}
            direction={isPhone ? 'forward' : 'none'}
            focus={keyed !== undefined && keyed === current ? false : 'title'}
            label="Loading the conversation"
          >
            {item ? (
              <>
                <header className="part-inbox-head">
                  <div className="part-inbox-title">
                    <span className="part-back">
                      <IconButton
                        icon="left"
                        label="Back to the list"
                        onClick={() => onOpen(undefined)}
                      />
                    </span>
                    <h2>{item.subject}</h2>
                    {panel !== undefined && (
                      <IconButton
                        icon={isWide ? 'sidebar' : 'user'}
                        label={`${isBeside ? 'Hide' : 'Show'} the ${panelLabel.toLowerCase()}`}
                        aria-pressed={isWide ? isBeside : undefined}
                        onClick={() => (isWide ? setPanelShown(!isPanelShown) : setDrawer(true))}
                      />
                    )}
                  </div>
                  {tools && <div className="part-inbox-tools">{tools}</div>}
                </header>
                <div className="part-inbox-body" data-plain={reply === undefined ? '' : undefined}>
                  {children}
                </div>
                {reply !== undefined && <div className="part-inbox-reply">{reply}</div>}
              </>
            ) : loading ? (
              <div className="part-inbox-body part-late" data-plain="">
                <Skeleton count={4} label="Loading" />
              </div>
            ) : (
              <div className="part-inbox-none">
                <EmptyState
                  icon={items.length ? 'inbox' : 'check'}
                  title={items.length ? 'Choose a conversation' : empty.title}
                  {...(items.length > 0 && {
                    line: 'J and K move through the list. ? shows all keys.',
                  })}
                />
              </div>
            )}
          </Swap>
        </article>
        {isBeside && (
          <aside className="part-inbox-panel" aria-label={panelLabel}>
            {panel}
          </aside>
        )}
        {panel !== undefined && !isWide && (
          <Drawer open={isDrawer} onOpenChange={setDrawer} title={panelLabel}>
            {panel}
          </Drawer>
        )}
        {shortcuts && <ShortcutsDialog groups={keys} />}
      </div>
    </AppFrame>
  );
}

/** Says ? to the dialog, so a person without the key finds it too. */
function ShortcutsButton() {
  return (
    <IconButton
      icon="question"
      label="Keyboard shortcuts"
      onClick={(event) => {
        event.currentTarget.dispatchEvent(
          new KeyboardEvent('keydown', { key: '?', bubbles: true }),
        );
      }}
    />
  );
}
