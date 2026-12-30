'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Problem } from '../../base/Controls';
import { CopyButton } from '../copy-button/CopyButton';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { useTasks } from '../../base/useTasks';
import './Conversation.css';

export type Turn = {
  id: string;
  from: 'person' | 'agent';
  /** Text, or parts such as `Markdown`, `ToolCalls` and `Approval` for the agent. */
  content: ReactNode;
  /** When it was said. The thread then has a line for each day. */
  at?: Date | string | number;
  /** The words alone. They give the turn a copy button, and fill the box for an edit. */
  text?: string;
  /** Who answered, when there are several agents. */
  author?: { name: string; src?: string };
  /** The answer in view out of several, such as 2 of 3. */
  versions?: { at: number; total: number; onMove: (at: number) => void };
  /** It did not work. */
  failed?: { reason: string; onRetry?: (() => void | Promise<void>) | undefined } | undefined;
  /** What the person thought of this answer. */
  feedback?: 'good' | 'bad' | null | undefined;
  /** Quiet facts under an answer, such as ["3 steps", "4.2s", "$0.02"]. */
  facts?: string[] | undefined;
  /** `false` takes the actions off this turn, such as while it is written. */
  actions?: boolean;
};

export type ConversationProps = {
  turns: Turn[];
  /** Under the last turn while the agent works, such as `Thinking`. */
  working?: ReactNode;
  /** Shown before the first turn. */
  empty?: ReactNode;
  /** Writes the answer again. */
  onRetry?: ((id: string) => void | Promise<void>) | undefined;
  /** Changes what the person said, and sends it again. The turn needs `text`. */
  onEdit?: ((id: string, text: string) => void | Promise<void>) | undefined;
  /** Good or bad answer. A second press takes it back. */
  onFeedback?: ((id: string, value: 'good' | 'bad' | null) => void | Promise<void>) | undefined;
  /** The thread is on its way. */
  loading?: boolean | undefined;
  /** It did not load, and why. */
  problem?: string | undefined;
  onReload?: (() => void) | undefined;
};

const nearEnd = 80;

const dayOf = (at: Date | string | number) => new Date(at).toDateString();
const dayName = (at: Date | string | number) => {
  const day = 86_400_000;
  if (dayOf(at) === dayOf(Date.now())) return 'Today';
  if (dayOf(at) === dayOf(Date.now() - day)) return 'Yesterday';
  return format.date(at);
};

function Edit({
  text,
  onSend,
  onCancel,
}: {
  text: string;
  onSend: (text: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(text);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const send = () => {
    if (!draft.trim()) return;
    void run('send', () => onSend(draft.trim()), onCancel);
  };
  return (
    <div className="part-edit">
      <textarea
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just pressed Edit.
        autoFocus
        aria-label="Edit your message"
        value={draft}
        readOnly={isBusy('send')}
        onFocus={(event) =>
          event.target.setSelectionRange(event.target.value.length, event.target.value.length)
        }
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            return onCancel();
          }
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
      />
      {failure('send') && <Problem>{failure('send')}</Problem>}
      <div>
        <Button quiet onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!draft.trim()} busy={isBusy('send')} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

function Item({
  turn,
  isLast,
  onRetry,
  onEdit,
  onFeedback,
}: { turn: Turn; isLast: boolean } & Pick<ConversationProps, 'onRetry' | 'onEdit' | 'onFeedback'>) {
  const [isEditing, setEditing] = useState(false);
  const [own, setOwn] = useState<'good' | 'bad' | null>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isPerson = turn.from === 'person';
  const copy = turn.text;
  const feedback = turn.feedback !== undefined ? turn.feedback : own;
  const canEdit = isPerson && onEdit && copy !== undefined;
  const canRetry = !isPerson && onRetry && !turn.failed;
  const canRate = !isPerson && onFeedback && !turn.failed;
  const hasActions =
    turn.actions !== false &&
    !isEditing &&
    !!(copy || canEdit || canRetry || canRate || turn.versions || turn.facts?.length);
  const rate = (value: 'good' | 'bad') => {
    const next = feedback === value ? null : value;
    setOwn(next);
    void run('rate', () => onFeedback!(turn.id, next));
  };
  const move = turn.versions;
  return (
    <div className="part-turn" data-from={turn.from} data-last={isLast ? '' : undefined}>
      <span className="part-hidden">{isPerson ? 'You' : (turn.author?.name ?? 'Agent')}</span>
      {turn.author && !isPerson && (
        <div className="part-author" aria-hidden="true">
          <Avatar
            name={turn.author.name}
            agent
            size="small"
            {...(turn.author.src && { src: turn.author.src })}
          />
          {turn.author.name}
        </div>
      )}
      {isEditing ? (
        <Edit
          text={copy!}
          onSend={(text) => onEdit!(turn.id, text)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="part-said">{turn.content}</div>
      )}
      {turn.failed && (
        <div className="part-failed" role="alert">
          <Icon name="warning" />
          <span>{turn.failed.reason}</span>
          {turn.failed.onRetry && (
            <Button
              quiet
              once
              icon="retry"
              busy={isBusy('again')}
              onClick={() => run('again', turn.failed!.onRetry!)}
            >
              Try again
            </Button>
          )}
        </div>
      )}
      {(failure('retry') ?? failure('rate') ?? failure('again')) && (
        <Problem>{failure('retry') ?? failure('rate') ?? failure('again')}</Problem>
      )}
      {hasActions && (
        <div className="part-actions">
          {move && move.total > 1 && (
            <span className="part-versions">
              <IconButton
                icon="left"
                label="Previous answer"
                stays
                disabled={move.at <= 1}
                onClick={() => move.onMove(move.at - 1)}
              />
              <span aria-live="polite">
                {move.at} of {move.total}
              </span>
              <IconButton
                icon="right"
                label="Next answer"
                stays
                disabled={move.at >= move.total}
                onClick={() => move.onMove(move.at + 1)}
              />
            </span>
          )}
          {copy && <CopyButton text={copy} />}
          {canEdit && <IconButton icon="edit" label="Edit" onClick={() => setEditing(true)} />}
          {canRetry && (
            <IconButton
              icon="retry"
              label="Write it again"
              disabled={isBusy('retry')}
              stays
              onClick={() => run('retry', () => onRetry(turn.id))}
            />
          )}
          {canRate && (
            <>
              <span className="part-rate" data-on={feedback === 'good' ? '' : undefined}>
                <IconButton
                  icon="thumbUp"
                  label="Good answer"
                  aria-pressed={feedback === 'good'}
                  onClick={() => rate('good')}
                />
              </span>
              <span className="part-rate" data-on={feedback === 'bad' ? '' : undefined}>
                <IconButton
                  icon="thumbDown"
                  label="Bad answer"
                  aria-pressed={feedback === 'bad'}
                  onClick={() => rate('bad')}
                />
              </span>
            </>
          )}
          {turn.facts && turn.facts.length > 0 && (
            <span className="part-facts">{turn.facts.join(' · ')}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function Conversation({
  turns,
  working,
  empty,
  onRetry,
  onEdit,
  onFeedback,
  loading,
  problem,
  onReload,
}: ConversationProps) {
  const box = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);

  useLayoutEffect(() => {
    const el = box.current!;
    const follow = () => {
      if (isAtEnd.current) el.scrollTop = el.scrollHeight;
    };
    follow();
    const sizes = new ResizeObserver(follow);
    sizes.observe(el);
    sizes.observe(el.firstElementChild!);
    return () => sizes.disconnect();
  }, []);

  // A line stands before the first turn of each day. Turns without a time belong to the day before.
  const days = turns.map((turn) => (turn.at === undefined ? undefined : dayOf(turn.at)));
  const startsDay = (at: number) =>
    days[at] !== undefined && days[at] !== days.slice(0, at).filter(Boolean).at(-1);
  return (
    <div
      ref={box}
      className="part-box part-conversation part-soft-edge"
      role="log"
      aria-label="Conversation"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
      tabIndex={0}
      onScroll={({ currentTarget: el }) => {
        isAtEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < nearEnd;
      }}
    >
      <div>
        {problem ? (
          <div className="part-load-failed" role="alert">
            <Icon name="warning" />
            <strong>This chat did not load</strong>
            <p>{problem}</p>
            {onReload && (
              <Button quiet icon="retry" onClick={onReload}>
                Try again
              </Button>
            )}
          </div>
        ) : loading ? (
          <div className="part-thread-skeleton" role="status" aria-label="Loading the chat">
            <i />
            <span />
            <span />
            <span />
            <i />
            <span />
            <span />
          </div>
        ) : (
          <>
            {turns.length === 0 && empty}
            {turns.map((turn, at) => (
              <div key={turn.id} className="part-slot" data-from={turn.from}>
                {startsDay(at) && <div className="part-day">{dayName(turn.at!)}</div>}
                <Item
                  turn={turn}
                  isLast={at === turns.length - 1 && !working}
                  onRetry={onRetry}
                  onEdit={onEdit}
                  onFeedback={onFeedback}
                />
              </div>
            ))}
            {working && (
              <div className="part-turn" data-from="agent">
                <div className="part-said">{working}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
