'use client';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Tag, type Tone } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import { choseFromPalette, givesFocusBack } from '../../base/keyboard';
import { usePortal } from '../../base/portal';
import './CommandPalette.css';

export type Command = {
  id: string;
  label: string;
  icon?: IconName;
  /** Other words people type for it. */
  words?: string;
  keys?: string;
  /** A quiet fact under or beside the name, such as "Fern & Co · $12,400". */
  line?: string;
  /** For a person or a company: initials, or their picture, in place of the icon. */
  person?: { name: string; src?: string };
  tag?: { text: string; tone?: Tone };
  onPress: () => void;
};

export type CommandPaletteProps = {
  open: boolean;
  /** It also opens and closes with ⌘K or Ctrl K. */
  onOpenChange: (open: boolean) => void;
  /** Put what people do most first. */
  groups: { name: string; commands: Command[] }[];
  placeholder?: string;
  /** What was opened last. It shows first while nothing is typed. */
  recent?: Command[];
  /** Hears the typed words, to search on a server. Then `groups` shows as it is given. */
  onQuery?: (query: string) => void;
  /** True while the server searches. The old results stay. */
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
  /** What to offer when nothing matches, such as "New deal called …". */
  noMatch?: (query: string) => Command[];
};

const textOf = (command: Command) =>
  `${command.label} ${command.words ?? ''} ${command.line ?? ''}`.toLowerCase();

const matches = (command: Command, query: string) => {
  const text = textOf(command);
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

/** How well the name fits: its start, then the start of a word, then anywhere, then other words. */
const scoreOf = (command: Command, query: string) => {
  const label = command.label.toLowerCase();
  const typed = query.toLowerCase();
  if (label.startsWith(typed)) return 3;
  if (label.includes(` ${typed}`)) return 2;
  return label.includes(typed) ? 1 : 0;
};
/** At once, so a key pressed right after ⌘K is not lost. */
const takesFocus = (input: HTMLInputElement | null) => input?.focus();

type Group = { name: string; items: Command[] };
/** The best match comes first, so Enter opens it. */
const ranked = (groups: Group[], query: string) => {
  const best = (group: Group) => scoreOf(group.items[0]!, query);
  return groups
    .map(({ name, items }) => ({
      name,
      items: [...items].sort((a, b) => scoreOf(b, query) - scoreOf(a, query)),
    }))
    .sort((a, b) => best(b) - best(a));
};

/** The typed letters stand out in the name. */
function Marked({ text, query }: { text: string; query: string }): ReactNode {
  const word = query.trim().toLowerCase();
  const at = word ? text.toLowerCase().indexOf(word) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + word.length)}</mark>
      {text.slice(at + word.length)}
    </>
  );
}

export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = 'Search or type a command',
  recent = [],
  onQuery,
  loading,
  problem,
  onRetry,
  noMatch,
}: CommandPaletteProps) {
  const portal = usePortal();
  const [query, setQuery] = useState('');
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      onOpenChange(!open);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [open, onOpenChange]);

  const words = query.trim();
  let found: Group[] = groups
    .map(({ name, commands }) => ({
      name,
      items: onQuery || !words ? commands : commands.filter((each) => matches(each, words)),
    }))
    .filter((group) => group.items.length > 0);
  if (!onQuery && words) found = ranked(found, words);
  if (!words && recent.length) {
    found.unshift({
      name: 'Recent',
      items: recent.map((each) => ({ ...each, id: `recent ${each.id}` })),
    });
  }
  const isNone = words !== '' && found.length === 0 && !loading && !problem;
  if (isNone && noMatch) found.push({ name: 'Instead', items: noMatch(words) });
  // While the server searches, the list of the last answer stays as it is.
  const key = found
    .map(({ name, items }) => `${name}:${items.map((each) => `${each.id} ${each.label}`).join()}`)
    .join(';');
  const [answered, setAnswered] = useState({ key, found });
  if (!loading && answered.key !== key) setAnswered({ key, found });
  const list = loading ? answered.found : found;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      onOpenChangeComplete={(next) => {
        if (next) return;
        setQuery('');
        onQuery?.('');
      }}
    >
      <Dialog.Portal container={portal}>
        <Dialog.Backdrop className="part-veil" />
        <Dialog.Popup
          ref={givesFocusBack}
          className="part-box part-popup part-palette"
          data-often=""
          aria-label="Commands"
        >
          <Autocomplete.Root
            inline
            open
            autoHighlight="always"
            filter={null}
            items={list}
            value={query}
            onValueChange={(next, details) => {
              // A chosen row does not become the typed text.
              if (details.reason === 'item-press') return;
              setQuery(next);
              onQuery?.(next.trim());
            }}
            itemToStringValue={(command: Command) => command.label}
          >
            <div className="part-find" data-loading={loading ? '' : undefined}>
              <Icon name="search" />
              <Autocomplete.Input
                ref={takesFocus}
                placeholder={placeholder}
                aria-label={placeholder}
              />
              {loading && <span className="part-finding" role="status" aria-label="Searching" />}
            </div>
            {problem && (
              <div className="part-none" role="alert">
                <p>{problem}</p>
                {onRetry && (
                  <Button quiet icon="retry" onClick={onRetry}>
                    Try again
                  </Button>
                )}
              </div>
            )}
            {isNone && (
              <p className="part-none" role="status">
                Nothing found for “{words}”.
              </p>
            )}
            <Autocomplete.List className="part-list">
              {(group: { name: string; items: Command[] }) => (
                <Autocomplete.Group key={group.name} items={group.items}>
                  <Autocomplete.GroupLabel className="part-group">
                    {group.name}
                  </Autocomplete.GroupLabel>
                  <Autocomplete.Collection>
                    {(command: Command) => (
                      <Autocomplete.Item
                        key={command.id}
                        value={command}
                        className="part-item"
                        onClick={() => {
                          choseFromPalette();
                          onOpenChange(false);
                          command.onPress();
                        }}
                      >
                        {command.person ? (
                          <Avatar
                            name={command.person.name}
                            size="small"
                            {...(command.person.src && { src: command.person.src })}
                          />
                        ) : (
                          command.icon && (
                            <span className="part-mark">
                              <Icon name={command.icon} />
                            </span>
                          )
                        )}
                        <span className="part-name">
                          <span>
                            <Marked text={command.label} query={words} />
                          </span>
                          {command.line && <small>{command.line}</small>}
                        </span>
                        {command.tag && <Tag tone={command.tag.tone}>{command.tag.text}</Tag>}
                        {command.keys && <span className="part-last">{command.keys}</span>}
                      </Autocomplete.Item>
                    )}
                  </Autocomplete.Collection>
                </Autocomplete.Group>
              )}
            </Autocomplete.List>
          </Autocomplete.Root>
          <p className="part-hints" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> move
            </span>
            <span>
              <kbd>↵</kbd> open
            </span>
            <span>
              <kbd>esc</kbd> close
            </span>
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
