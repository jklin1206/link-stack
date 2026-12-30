'use client';
import { Dialog as Base } from '@base-ui/react/dialog';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Problem } from '../../base/Controls';
import { dayOf } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format, shortenMiddle } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { skipsMotion } from '../../base/motion';
import { usePortal } from '../../base/portal';
import { Skeleton } from '../skeleton/Skeleton';
import { dateAt, sayClock, sayDayOf, type When } from '../../base/when';
import './Thread.css';

export type ThreadFile = {
  id: string;
  name: string;
  /** In bytes. */
  size?: number;
  /** Where it downloads from. */
  url?: string;
  /** A picture to show in place of the name. */
  preview?: string;
};

export type ThreadMessage = {
  type?: 'message';
  id: string;
  from: { name: string; src?: string; agent?: boolean };
  /** `customer` stands on the left, `team` on the right. */
  side: 'customer' | 'team';
  /** Only the team sees it. It never looks like a reply. */
  note?: boolean;
  text: ReactNode;
  at: When;
  files?: ThreadFile[];
  state?: 'sending' | 'failed' | 'sent';
  /** For a failed message. */
  onRetry?: () => void;
  /** While a sent message can still be stopped. */
  onTakeBack?: () => void;
};
/** One quiet line, such as "Noor set the priority to high". */
export type ThreadEvent = { type: 'event'; id: string; text: ReactNode; at: When };
export type ThreadItem = ThreadMessage | ThreadEvent;

export type ThreadProps = {
  /** The oldest first. */
  items: ThreadItem[];
  /** The id of the first item that came since the person last looked. */
  newSince?: string | undefined;
  /** More items than this fold the older ones away. Set 0 to show all. */
  foldAfter?: number;
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
  now?: When;
  label?: string;
};

const nearEnd = 80;
const keptAtEnd = 4;
const toEnd = (el: HTMLElement | null, smooth?: boolean) =>
  el?.scrollTo({
    top: el.scrollHeight,
    behavior: smooth && !skipsMotion() ? 'smooth' : 'instant',
  });

function Files({ files }: { files: ThreadFile[] }) {
  const portal = usePortal();
  const [shown, setShown] = useState<ThreadFile>();
  return (
    <ul className="part-thread-files" aria-label="Attachments">
      {files.map((file) => (
        <li key={file.id}>
          {file.preview ? (
            <button
              type="button"
              className="part-thread-picture"
              aria-label={`Open ${file.name}`}
              onClick={() => setShown(file)}
            >
              <img src={file.preview} alt="" />
              <span>{shortenMiddle(file.name, 24)}</span>
            </button>
          ) : (
            <a
              className="part-thread-file"
              {...(file.url && { href: file.url, download: file.name })}
            >
              <span className="part-thread-file-mark">
                <Icon name="file" />
              </span>
              <span>
                <strong>{shortenMiddle(file.name, 28)}</strong>
                <span>{file.size === undefined ? 'File' : format.bytes(file.size)}</span>
              </span>
              {file.url && <Icon name="download" />}
            </a>
          )}
        </li>
      ))}
      <Base.Root open={shown !== undefined} onOpenChange={(open) => !open && setShown(undefined)}>
        <Base.Portal container={portal}>
          <Base.Backdrop className="part-veil" />
          <Base.Popup className="part-box part-thread-view">
            <header>
              <Base.Title>{shown?.name}</Base.Title>
              {shown?.url && (
                <a href={shown.url} download={shown.name}>
                  <Icon name="download" />
                  Download
                </a>
              )}
              <Base.Close render={<IconButton icon="cross" label="Close" />} />
            </header>
            <img src={shown?.preview} alt={shown?.name ?? ''} />
          </Base.Popup>
        </Base.Portal>
      </Base.Root>
    </ul>
  );
}

function Message({ message }: { message: ThreadMessage }) {
  const { from, side, note, state, files } = message;
  return (
    <article
      className="part-thread-message"
      data-side={note ? 'note' : side}
      data-state={state}
      aria-label={`${note ? 'Internal note' : 'Message'} from ${from.name}`}
    >
      <Avatar
        name={from.name}
        size="small"
        {...(from.src && { src: from.src })}
        {...(from.agent && { agent: true })}
      />
      <div className="part-thread-body">
        <header>
          <strong>{from.name}</strong>
          <time dateTime={dateAt(message.at).toISOString()}>{sayClock(message.at)}</time>
          {note && (
            <span className="part-thread-note">
              <Icon name="lock" />
              Internal note
            </span>
          )}
        </header>
        <div className="part-thread-bubble">
          <div className="part-thread-text">{message.text}</div>
          {files && files.length > 0 && <Files files={files} />}
        </div>
        {state === 'sending' && (
          <p className="part-thread-state" role="status">
            <i aria-hidden="true" />
            Sending
          </p>
        )}
        {state === 'failed' && (
          <p className="part-thread-state" data-bad="">
            <Icon name="warning" />
            <Problem>Not sent</Problem>
            {message.onRetry && (
              <button type="button" onClick={message.onRetry}>
                Try again
              </button>
            )}
          </p>
        )}
        {state === 'sent' && (
          <p className="part-thread-state" role="status">
            <Icon name="check" />
            Sent
            {message.onTakeBack && (
              <button type="button" onClick={message.onTakeBack}>
                Take back
              </button>
            )}
          </p>
        )}
      </div>
    </article>
  );
}

/** A conversation with a customer. It fills the box around it and keeps the newest in view. */
export function Thread({
  items,
  newSince,
  foldAfter = 8,
  loading,
  problem,
  onRetry,
  now,
  label = 'Conversation',
}: ThreadProps) {
  const box = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);
  const [isAway, setAway] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const last = items.at(-1)?.id;
  const count = items.length;
  const firstNew = items.findIndex((each) => each.id === newSince);
  const tailFrom = Math.min(count - keptAtEnd, firstNew < 0 ? count : firstNew);
  const folds = !isOpen && foldAfter > 0 && count > foldAfter && tailFrom > 2;
  const isReady = !loading && !problem;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !isReady) return;
    const sizes = new ResizeObserver(() => isAtEnd.current && toEnd(el));
    sizes.observe(el);
    sizes.observe(el.firstElementChild!);
    toEnd(el);
    // What is new starts in view, also when it does not fit.
    const mark = el.querySelector('.part-thread-new');
    if (mark && mark.getBoundingClientRect().top < el.getBoundingClientRect().top) {
      isAtEnd.current = false;
      mark.scrollIntoView({ block: 'nearest' });
      setAway(true);
    }
    return () => sizes.disconnect();
  }, [isReady]);

  // The person's own message always comes into view.
  const newest = items.at(-1);
  const isOwn = newest !== undefined && newest.type !== 'event' && newest.state === 'sending';
  useLayoutEffect(() => {
    if (last !== undefined && (isAtEnd.current || isOwn)) toEnd(box.current);
  }, [last, isOwn]);

  const rows: ReactNode[] = [];
  let day = '';
  items.forEach((item, index) => {
    if (folds && index >= 1 && index < tailFrom) {
      if (index === 1) {
        rows.push(
          <button
            key="older"
            type="button"
            className="part-thread-older"
            onClick={() => setOpen(true)}
          >
            {format.count(tailFrom - 1)} earlier messages
          </button>,
        );
      }
      return;
    }
    const its = dayOf(dateAt(item.at));
    if (its !== day) {
      day = its;
      rows.push(
        <h3 key={`day ${its}`} className="part-thread-day">
          {sayDayOf(item.at, now)}
        </h3>,
      );
    }
    if (item.id === newSince) {
      rows.push(
        <div key="new" className="part-thread-new" role="separator" aria-label="New messages">
          <span>New since you last looked</span>
        </div>,
      );
    }
    rows.push(
      item.type === 'event' ? (
        <p key={item.id} className="part-thread-event">
          <span>{item.text}</span>
          <time dateTime={dateAt(item.at).toISOString()}>{sayClock(item.at)}</time>
        </p>
      ) : (
        <Message key={item.id} message={item} />
      ),
    );
  });

  return (
    <div className="part-box part-thread">
      <div
        ref={box}
        className="part-thread-scroll part-soft-edge"
        role="log"
        aria-label={label}
        aria-busy={loading || undefined}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
        tabIndex={0}
        onScroll={({ currentTarget: el }) => {
          isAtEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < nearEnd;
          setAway(!isAtEnd.current);
        }}
      >
        <div>
          {loading ? (
            <Skeleton shape="rows" count={4} label="Loading the conversation" />
          ) : problem ? (
            <EmptyState icon="warning" title="The conversation did not load" line={problem}>
              {onRetry && (
                <Button quiet icon="retry" onClick={onRetry}>
                  Try again
                </Button>
              )}
            </EmptyState>
          ) : count === 0 ? (
            <EmptyState icon="chat" title="No messages yet" />
          ) : (
            rows
          )}
        </div>
      </div>
      <button
        type="button"
        className="part-thread-end"
        data-shown={isAway ? '' : undefined}
        inert={!isAway}
        onClick={() => {
          isAtEnd.current = true;
          setAway(false);
          toEnd(box.current, true);
          box.current?.focus({ preventScroll: true });
        }}
      >
        <Icon name="down" />
        Newest
      </button>
    </div>
  );
}
