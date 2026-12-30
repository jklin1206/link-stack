'use client';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import { SearchField } from '../search-field/SearchField';
import { Skeleton } from '../skeleton/Skeleton';
import { Spinner } from '../spinner/Spinner';
import { useTasks } from '../../base/useTasks';
import './ChatHistory.css';

export type Chat = {
  id: string;
  title: string;
  /** The last thing that happened in it. */
  at: Date | string | number;
  /** `running`: the agent works. `waiting`: it waits for the person. */
  state?: 'running' | 'waiting' | 'failed' | undefined;
  pinned?: boolean | undefined;
  /** The passage that a search found. */
  match?: string | undefined;
};

export type ChatHistoryProps = {
  chats: Chat[];
  /** The chat on screen. */
  current?: string | undefined;
  onOpen: (id: string) => void;
  onNew?: (() => void) | undefined;
  onRename?: ((id: string, title: string) => void | Promise<void>) | undefined;
  onPin?: ((id: string, pinned: boolean) => void | Promise<void>) | undefined;
  /**
   * Without `onRestore`, the chat leaves the list and this runs when the chance to undo ends:
   * the person closes the line, deletes another, or leaves.
   */
  onDelete?: ((id: string) => void | Promise<void>) | undefined;
  /** Brings a deleted chat back. With it, `onDelete` runs at once. */
  onRestore?: ((id: string) => void | Promise<void>) | undefined;
  /** For a search by the server. Without it, the list searches its own titles. */
  query?: string | undefined;
  onQuery?: ((query: string) => void) | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
};

const day = 86_400_000;
const startOfDay = (at: number) => new Date(at).setHours(0, 0, 0, 0);
const groupOf = (at: Date | string | number) => {
  const days = Math.round((startOfDay(Date.now()) - startOfDay(new Date(at).getTime())) / day);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return 'Previous 7 days';
  if (days <= 30) return 'Previous 30 days';
  return 'Older';
};
const states = { running: 'Working', waiting: 'Waiting for you', failed: 'Failed' };

/** The arrows go through the chats. */
const move = (event: KeyboardEvent<HTMLElement>) => {
  const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
  if (!by || !(event.target instanceof HTMLButtonElement)) return;
  const all = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('.part-open')];
  const at = all.indexOf(event.target);
  if (at < 0) return;
  event.preventDefault();
  all[at + by]?.focus();
};

function Row({
  chat,
  isCurrent,
  onOpen,
  onRename,
  onPin,
  onDelete,
}: {
  chat: Chat;
  isCurrent: boolean;
  onOpen: () => void;
  onRename: ChatHistoryProps['onRename'] | undefined;
  onPin: ChatHistoryProps['onPin'] | undefined;
  onDelete: (() => void) | undefined;
}) {
  const [draft, setDraft] = useState<string>();
  const open = useRef<HTMLButtonElement>(null);
  const returns = useRef(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  useEffect(() => {
    if (draft !== undefined || !returns.current) return;
    returns.current = false;
    open.current?.focus();
  }, [draft]);
  const save = () => {
    const title = draft?.trim();
    if (title === undefined || isBusy('rename')) return;
    if (!title || title === chat.title) return setDraft(undefined);
    void run(
      'rename',
      () => onRename!(chat.id, title),
      () => setDraft(undefined),
    );
  };
  const items: MenuEntry[] = [
    ...(onRename
      ? [{ label: 'Rename', icon: 'edit' as const, onPress: () => setDraft(chat.title) }]
      : []),
    ...(onPin
      ? [
          {
            label: chat.pinned ? 'Unpin' : 'Pin',
            icon: 'pin' as const,
            onPress: () => void run('pin', () => onPin(chat.id, !chat.pinned)),
          },
        ]
      : []),
    ...(onDelete
      ? [{ label: 'Delete', icon: 'trash' as const, danger: true, onPress: onDelete }]
      : []),
  ];
  const trouble = failure('rename') ?? failure('pin');
  return (
    <li data-current={isCurrent ? '' : undefined} data-state={chat.state}>
      {draft === undefined ? (
        <>
          <button
            ref={open}
            type="button"
            className="part-open"
            aria-current={isCurrent ? 'page' : undefined}
            onClick={onOpen}
            onDoubleClick={() => onRename && setDraft(chat.title)}
            onKeyDown={(event) => {
              if (event.key === 'F2' && onRename) setDraft(chat.title);
            }}
          >
            <span>
              <span className="part-name">{chat.title}</span>
              {chat.match && <span className="part-match">{chat.match}</span>}
              {chat.state === 'waiting' && <span className="part-state">{states.waiting}</span>}
            </span>
          </button>
          {chat.state && <span className="part-dot" role="img" aria-label={states[chat.state]} />}
          {items.length > 0 && (
            <Menu
              align="end"
              items={items}
              trigger={<IconButton icon="more" label={`Actions for ${chat.title}`} />}
            />
          )}
        </>
      ) : (
        <input
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just chosen Rename.
          autoFocus
          aria-label="Chat name"
          value={draft}
          readOnly={isBusy('rename')}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              returns.current = true;
              save();
            }
            if (event.key !== 'Escape') return;
            event.stopPropagation();
            returns.current = true;
            setDraft(undefined);
          }}
        />
      )}
      {trouble && <Problem>{trouble}</Problem>}
    </li>
  );
}

export function ChatHistory({
  chats,
  current,
  onOpen,
  onNew,
  onRename,
  onPin,
  onDelete,
  onRestore,
  query,
  onQuery,
  loading,
  problem,
  onRetry,
}: ChatHistoryProps) {
  const [ownQuery, setOwnQuery] = useState('');
  const search = query ?? ownQuery;
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [removed, setRemoved] = useState<Chat>();
  const waiting = useRef<string>(undefined);
  const commit = useRef(onDelete);
  const { failure, run } = useTasks({ forgets: true });
  useEffect(() => {
    commit.current = onDelete;
  });
  useEffect(() => {
    const flush = () => {
      const id = waiting.current;
      waiting.current = undefined;
      if (id) void commit.current?.(id);
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const show = (id: string) => setGone((old) => new Set([...old].filter((each) => each !== id)));
  const finish = () => {
    const id = waiting.current;
    waiting.current = undefined;
    setRemoved(undefined);
    if (!id) return;
    void run('delete', async () => {
      try {
        await onDelete!(id);
      } catch (error) {
        show(id);
        throw error;
      }
    });
  };
  const remove = (chat: Chat) => {
    finish();
    setGone((old) => new Set(old).add(chat.id));
    setRemoved(chat);
    if (!onRestore) {
      waiting.current = chat.id;
      return;
    }
    void run('delete', async () => {
      try {
        await onDelete!(chat.id);
      } catch (error) {
        show(chat.id);
        setRemoved(undefined);
        throw error;
      }
    });
  };
  const undo = () => {
    const chat = removed!;
    setRemoved(undefined);
    if (waiting.current === chat.id) {
      waiting.current = undefined;
      return show(chat.id);
    }
    void run('delete', async () => {
      await onRestore!(chat.id);
      show(chat.id);
    });
  };

  const wanted = search.trim().toLowerCase();
  const shown = chats
    .filter((chat) => !gone.has(chat.id))
    .filter((chat) => onQuery || !wanted || chat.title.toLowerCase().includes(wanted))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const groups = new Map<string, Chat[]>();
  for (const chat of shown.filter((each) => each.pinned)) {
    groups.set('Pinned', [...(groups.get('Pinned') ?? []), chat]);
  }
  for (const chat of shown.filter((each) => !each.pinned)) {
    const name = groupOf(chat.at);
    groups.set(name, [...(groups.get(name) ?? []), chat]);
  }

  return (
    <nav className="part-box part-chat-history" aria-label="Past chats">
      <div className="part-head">
        <strong>Chats</strong>
        {onNew && <IconButton icon="add" label="New chat" onClick={onNew} />}
      </div>
      <SearchField
        placeholder="Search chats"
        value={search}
        {...(wanted && !loading && { count: shown.length })}
        onChange={(next) => {
          setOwnQuery(next);
          onQuery?.(next);
        }}
      />
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- The arrows are a shortcut between the buttons. */}
      <div className="part-groups part-soft-edge" onKeyDown={move}>
        {problem ? (
          <div className="part-none">
            <Problem>{problem}</Problem>
            {onRetry && (
              <Button quiet icon="retry" onClick={onRetry}>
                Try again
              </Button>
            )}
          </div>
        ) : loading && !shown.length ? (
          <Skeleton shape="lines" count={6} label="Loading your chats" />
        ) : !shown.length ? (
          <div className="part-none">
            <p>{wanted ? `No chat matches “${search.trim()}”.` : 'Your chats show here.'}</p>
            {wanted && (
              <Button
                quiet
                onClick={() => {
                  setOwnQuery('');
                  onQuery?.('');
                }}
              >
                Clear the search
              </Button>
            )}
          </div>
        ) : (
          <>
            {loading && <Spinner label="Searching" />}
            {[...groups].map(([name, rows]) => (
              <section key={name} aria-label={name}>
                <h3>{name}</h3>
                <ul>
                  {rows.map((chat) => (
                    <Row
                      key={chat.id}
                      chat={chat}
                      isCurrent={chat.id === current}
                      onOpen={() => onOpen(chat.id)}
                      onRename={onRename}
                      onPin={onPin}
                      onDelete={onDelete && (() => remove(chat))}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
      {failure('delete') && <Problem>{failure('delete')}</Problem>}
      {removed && (
        <div className="part-removed" role="status">
          <Icon name="trash" />
          <span>Deleted “{removed.title}”</span>
          <button type="button" onClick={undo}>
            Undo
          </button>
          <IconButton icon="cross" label="Close" onClick={finish} />
        </div>
      )}
    </nav>
  );
}
