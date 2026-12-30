'use client';
import { Fragment, useState, type ReactNode } from 'react';
import { Button, Icon, Problem, Tag, type Tone } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/base.css';
import { Popover } from '../popover/Popover';
import { Reactions, type Reaction } from '../reactions/Reactions';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Skeleton } from '../skeleton/Skeleton';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './ChangelogScreen.css';

export type ChangeType = 'new' | 'better' | 'fixed';
export type ChangelogIdea = { id: string; title: string; votes: number };
export type ChangelogEntry = {
  id: string;
  /** ISO date. */
  date: string;
  title: string;
  types: ChangeType[];
  text?: ReactNode;
  picture?: { src: string; alt: string } | undefined;
  /** The ideas this entry answers. */
  ideas?: ChangelogIdea[] | undefined;
  reactions?: Reaction[] | undefined;
};

type Common = {
  onReact?: ((entry: string, reaction: string, mine: boolean) => void | Promise<void>) | undefined;
  onOpenIdea?: ((id: string) => void) | undefined;
};

const kinds: Record<ChangeType, { label: string; tone: Tone }> = {
  new: { label: 'New', tone: 'busy' },
  better: { label: 'Better', tone: 'ok' },
  fixed: { label: 'Fixed', tone: 'you' },
};

function Types({ types }: { types: ChangeType[] }) {
  return (
    <span className="part-change-types">
      {types.map((type) => (
        <Tag key={type} tone={kinds[type].tone}>
          {kinds[type].label}
        </Tag>
      ))}
    </span>
  );
}

function Ideas({
  ideas,
  onOpenIdea,
}: {
  ideas: ChangelogIdea[];
  onOpenIdea: Common['onOpenIdea'];
}) {
  return (
    <ul className="part-change-ideas" aria-label="Asked for in">
      {ideas.map((idea) => (
        <li key={idea.id}>
          <button type="button" onClick={() => onOpenIdea?.(idea.id)}>
            <span>
              <Icon name="chevronUp" />
              {format.count(idea.votes)}
              <span className="part-hidden">votes</span>
            </span>
            {idea.title}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Body({ entry, onReact, onOpenIdea }: Common & { entry: ChangelogEntry }) {
  return (
    <>
      {entry.picture && (
        <img className="part-change-picture" src={entry.picture.src} alt={entry.picture.alt} />
      )}
      {entry.text && <div className="part-change-text">{entry.text}</div>}
      {entry.ideas && entry.ideas.length > 0 && (
        <Ideas ideas={entry.ideas} onOpenIdea={onOpenIdea} />
      )}
      {entry.reactions && (
        <Reactions
          label={`Reactions to ${entry.title}`}
          reactions={entry.reactions}
          onReact={(id, mine) => onReact?.(entry.id, id, mine)}
        />
      )}
    </>
  );
}

function Subscribe({ onSubscribe }: { onSubscribe: (email: string) => void | Promise<void> }) {
  const [email, setEmail] = useState('');
  const [wrong, setWrong] = useState<string>();
  const [done, setDone] = useState('');
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const send = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setWrong('Enter an email address, such as you@company.com.');
    }
    void run(
      'subscribe',
      () => onSubscribe(email.trim()),
      () => setDone(email.trim()),
    );
  };
  return (
    <Popover
      align="end"
      title={done ? 'Subscribed' : 'Get updates by email'}
      trigger={<Button icon={done ? 'check' : 'mail'}>{done ? 'Subscribed' : 'Subscribe'}</Button>}
    >
      {done ? (
        <p role="status">Each new entry goes to {done}.</p>
      ) : (
        <form
          className="part-subscribe"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            problem={wrong}
            onChange={(next) => {
              setEmail(next);
              setWrong(undefined);
            }}
          />
          {failure('subscribe') && <Problem>{failure('subscribe')}</Problem>}
          <Button busy={isBusy('subscribe')} onClick={send}>
            Subscribe
          </Button>
        </form>
      )}
    </Popover>
  );
}

export type ChangelogScreenProps = Common & {
  title?: string | undefined;
  line?: string | undefined;
  /** The newest first. */
  entries: ChangelogEntry[];
  /** The day this person was last here, as an ISO date. Newer entries are marked. */
  lastVisit?: string | undefined;
  onOpen: (id: string) => void;
  onSubscribe?: ((email: string) => void | Promise<void>) | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
  pageSize?: number | undefined;
};

export function ChangelogScreen({
  title = 'What’s new',
  line,
  entries,
  lastVisit,
  onOpen,
  onOpenIdea,
  onReact,
  onSubscribe,
  loading,
  problem,
  onRetry,
  pageSize = 10,
}: ChangelogScreenProps) {
  const [type, setType] = useState('all');
  const [pages, setPages] = useState(1);
  const matches = entries.filter(
    (entry) => type === 'all' || entry.types.includes(type as ChangeType),
  );
  const shown = matches.slice(0, pages * pageSize);
  const isNew = (entry: ChangelogEntry) => lastVisit !== undefined && entry.date > lastVisit;
  const fresh = shown.filter(isNew).length;

  return (
    <div className="part-box part-changelog">
      <header>
        <div>
          <h1>{title}</h1>
          {line && <p>{line}</p>}
        </div>
        {onSubscribe && <Subscribe onSubscribe={onSubscribe} />}
      </header>
      <div className="part-changelog-tools">
        <SegmentedControl
          label="Type"
          value={type}
          onChange={(next) => {
            setType(next);
            setPages(1);
          }}
          options={[
            { value: 'all', label: 'All' },
            ...Object.entries(kinds).map(([value, { label }]) => ({ value, label })),
          ]}
        />
        {fresh > 0 && (
          <span role="status">
            {format.plural(fresh, { one: '# new', other: '# new' })} since your last visit
          </span>
        )}
      </div>
      {problem !== undefined ? (
        <div role="alert">
          <EmptyState icon="warning" title={problem}>
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
          </EmptyState>
        </div>
      ) : loading && !entries.length ? (
        <Skeleton count={8} label="Loading changes" />
      ) : !matches.length ? (
        <EmptyState
          icon="megaphone"
          title={type === 'all' ? 'No changes yet' : 'Nothing of this type yet'}
        >
          {type !== 'all' && (
            <Button quiet onClick={() => setType('all')}>
              Show all
            </Button>
          )}
        </EmptyState>
      ) : (
        <ol className="part-changelog-list">
          {shown.map((entry, at) => (
            <Fragment key={entry.id}>
              {at > 0 && at === fresh && (
                <li className="part-changelog-seen" role="separator">
                  <span>Seen before</span>
                </li>
              )}
              <li className="part-changelog-entry" data-new={isNew(entry) ? '' : undefined}>
                <div className="part-changelog-date">
                  <time dateTime={entry.date}>{format.date(entry.date)}</time>
                  {isNew(entry) && <span>New to you</span>}
                </div>
                <article>
                  <Types types={entry.types} />
                  <h2>
                    <button type="button" onClick={() => onOpen(entry.id)}>
                      {entry.title}
                    </button>
                  </h2>
                  <Body entry={entry} onReact={onReact} onOpenIdea={onOpenIdea} />
                </article>
              </li>
            </Fragment>
          ))}
        </ol>
      )}
      {matches.length > shown.length && (
        <div className="part-changelog-more">
          <Button quiet onClick={() => setPages(pages + 1)}>
            Show older
          </Button>
        </div>
      )}
    </div>
  );
}

export type ChangelogArticleProps = Common & {
  entry: ChangelogEntry;
  /** The long text. It takes the place of `entry.text`. */
  children?: ReactNode;
  author?: string | undefined;
  onBack: () => void;
  /** The entry before and after in time. */
  previous?: { id: string; title: string } | undefined;
  next?: { id: string; title: string } | undefined;
  onOpen: (id: string) => void;
};

/** One entry as its own page. */
export function ChangelogArticle({
  entry,
  children,
  author,
  onBack,
  previous,
  next,
  onOpen,
  onReact,
  onOpenIdea,
}: ChangelogArticleProps) {
  return (
    <article className="part-box part-changelog part-change-page">
      <button type="button" className="part-change-back" onClick={onBack}>
        <Icon name="arrowLeft" />
        All changes
      </button>
      <header>
        <div>
          <div className="part-change-byline">
            <Types types={entry.types} />
            <time dateTime={entry.date}>{format.date(entry.date)}</time>
            {author && <span>{author}</span>}
          </div>
          <h1>{entry.title}</h1>
        </div>
      </header>
      <Body
        entry={children ? { ...entry, text: children } : entry}
        onReact={onReact}
        onOpenIdea={onOpenIdea}
      />
      {(previous || next) && (
        <nav aria-label="More entries">
          {previous && (
            <button type="button" onClick={() => onOpen(previous.id)}>
              <span>
                <Icon name="left" />
                Previous
              </span>
              {previous.title}
            </button>
          )}
          {next && (
            <button type="button" data-next="" onClick={() => onOpen(next.id)}>
              <span>
                Next
                <Icon name="right" />
              </span>
              {next.title}
            </button>
          )}
        </nav>
      )}
    </article>
  );
}
