'use client';
import { useId, useState, type ReactNode } from 'react';
import { Button, Icon } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import type { IconName } from '../../base/icons';
import '../../base/keyboard';
import '../../base/base.css';
import { Skeleton } from '../skeleton/Skeleton';
import './HelpScreen.css';

export type HelpTopic = { id: string; label: string; line?: string; icon?: IconName };
export type HelpEntry = {
  id: string;
  title: string;
  /** A first sentence, for the results. */
  excerpt?: string | undefined;
  /** The id of its topic. */
  topic?: string | undefined;
  popular?: boolean | undefined;
  /** The whole text, so the search finds words in it. */
  text?: string | undefined;
};

export type HelpScreenProps = {
  title?: string | undefined;
  topics: HelpTopic[];
  articles: HelpEntry[];
  onOpen: (id: string) => void;
  /** Without it, the topic opens here. */
  onOpenTopic?: ((id: string) => void) | undefined;
  /** Finds in another way, such as on a server. */
  search?: ((words: string) => HelpEntry[]) | undefined;
  onContact?: (() => void) | undefined;
  /** How long an answer takes, in a sentence. */
  contactLine?: string | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
};

/** Every word typed must be there. A match in the title comes first. */
export function searchHelp(words: string, articles: HelpEntry[]) {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  if (!wanted.length) return [];
  const has = (text: string) => wanted.every((word) => text.toLowerCase().includes(word));
  return articles
    .filter((each) => has(`${each.title} ${each.excerpt ?? ''} ${each.text ?? ''}`))
    .sort((a, b) => Number(has(b.title)) - Number(has(a.title)));
}

const marked = (text: string, words: string): ReactNode => {
  const wanted = words.split(/\s+/).filter(Boolean);
  if (!wanted.length) return text;
  const split = new RegExp(
    `(${wanted.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi',
  );
  return text.split(split).map((part, at) => (at % 2 ? <mark key={at}>{part}</mark> : part));
};

function Search({
  articles,
  search,
  onOpen,
  onContact,
  topics,
}: Pick<HelpScreenProps, 'articles' | 'search' | 'onOpen' | 'onContact' | 'topics'>) {
  const [words, setWords] = useState('');
  const [at, setAt] = useState(0);
  const id = useId();
  const typed = words.trim();
  const found = typed ? (search?.(typed) ?? searchHelp(typed, articles)).slice(0, 6) : [];
  const active = found[Math.min(at, found.length - 1)];
  return (
    <div className="part-help-search">
      <label>
        <Icon name="search" />
        <input
          type="search"
          role="combobox"
          aria-label="Search help"
          aria-expanded={Boolean(typed)}
          aria-controls={`${id}-list`}
          aria-activedescendant={active ? `${id}-${active.id}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Search help"
          value={words}
          onChange={(event) => {
            setWords(event.target.value);
            setAt(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setWords('');
            if (!found.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const by = event.key === 'ArrowDown' ? 1 : -1;
              setAt((at + by + found.length) % found.length);
            }
            if (event.key === 'Enter' && active) onOpen(active.id);
          }}
        />
      </label>
      {typed && (
        <div className="part-help-found">
          <ul id={`${id}-list`} role="listbox" aria-label="Results">
            {found.map((each) => (
              <li
                key={each.id}
                id={`${id}-${each.id}`}
                role="option"
                aria-selected={each.id === active?.id}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerMove={() => setAt(found.indexOf(each))}
                  onClick={() => onOpen(each.id)}
                >
                  <Icon name="file" />
                  <span>
                    <strong>{marked(each.title, typed)}</strong>
                    {each.excerpt && <span>{marked(each.excerpt, typed)}</span>}
                  </span>
                  <span>{topics.find((topic) => topic.id === each.topic)?.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <p role="status">
            {found.length ? (
              <span className="part-hidden">
                {format.plural(found.length, { one: '# article', other: '# articles' })}
              </span>
            ) : (
              `No article matches “${typed}”.`
            )}
          </p>
          {!found.length && onContact && (
            <Button quiet onClick={onContact}>
              Ask the team
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function HelpScreen({
  title = 'How can we help?',
  topics,
  articles,
  onOpen,
  onOpenTopic,
  search,
  onContact,
  contactLine,
  loading,
  problem,
  onRetry,
}: HelpScreenProps) {
  const [chosen, setChosen] = useState<string>();
  const topic = topics.find((each) => each.id === chosen);
  const listed = topic
    ? articles.filter((each) => each.topic === topic.id)
    : articles.filter((each) => each.popular);
  const countOf = (id: string) => articles.filter((each) => each.topic === id).length;

  return (
    <div className="part-box part-help">
      <header>
        <h1>{title}</h1>
        <Search {...{ articles, search, onOpen, onContact, topics }} />
      </header>
      {problem !== undefined ? (
        <div role="alert">
          <EmptyState icon="warning" title={problem}>
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
          </EmptyState>
        </div>
      ) : loading && !articles.length ? (
        <Skeleton shape="rows" count={6} label="Loading help" />
      ) : !articles.length && !topics.length ? (
        <EmptyState icon="book" title="No articles yet" />
      ) : (
        <>
          {!topic && topics.length > 0 && (
            <section aria-label="Topics">
              <h2>Topics</h2>
              <ul className="part-help-topics">
                {topics.map((each) => (
                  <li key={each.id}>
                    <button
                      type="button"
                      onClick={() => (onOpenTopic ? onOpenTopic(each.id) : setChosen(each.id))}
                    >
                      <i>
                        <Icon name={each.icon ?? 'book'} />
                      </i>
                      <span>
                        <strong>{each.label}</strong>
                        {each.line && <span>{each.line}</span>}
                        <span>
                          {format.plural(countOf(each.id), {
                            one: '# article',
                            other: '# articles',
                          })}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(topic || listed.length > 0) && (
            <section aria-label={topic?.label ?? 'Popular articles'}>
              {topic && (
                <button
                  type="button"
                  className="part-help-back"
                  onClick={() => setChosen(undefined)}
                >
                  <Icon name="arrowLeft" />
                  All topics
                </button>
              )}
              <h2>{topic?.label ?? 'Popular articles'}</h2>
              {listed.length ? (
                <ul className="part-help-list">
                  {listed.map((each) => (
                    <li key={each.id}>
                      <button type="button" onClick={() => onOpen(each.id)}>
                        <span>
                          {each.title}
                          {each.excerpt && <span>{each.excerpt}</span>}
                        </span>
                        <Icon name="right" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="part-help-none">No articles in this topic yet.</p>
              )}
            </section>
          )}
        </>
      )}
      {onContact && (
        <div className="part-help-contact">
          <div>
            <strong>Still stuck?</strong>
            <p>{contactLine ?? 'Write to the team.'}</p>
          </div>
          <Button icon="mail" onClick={onContact}>
            Contact support
          </Button>
        </div>
      )}
    </div>
  );
}
