'use client';
import { Button, Icon, Tag, type Tone } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import { Skeleton } from '../skeleton/Skeleton';
import { VoteButton } from '../vote-button/VoteButton';
import './IdeaCard.css';

export type IdeaStatus = { id: string; label: string; tone?: Tone | undefined };
export type Idea = {
  id: string;
  title: string;
  /** Up to two lines show. */
  text?: string | undefined;
  status?: IdeaStatus | undefined;
  category?: string | undefined;
  votes: number;
  voted?: boolean | undefined;
  comments?: number | undefined;
  /** When it was posted, as an ISO date. Sorting by newest needs it. */
  created?: string | undefined;
  isNew?: boolean | undefined;
  /** The team has answered it. */
  answered?: boolean | undefined;
  /** The title of the idea it is now part of. It takes no more votes. */
  mergedInto?: string | undefined;
};

export type IdeaCardProps = {
  idea: Idea;
  onOpen: (id: string) => void;
  onVote: (id: string, voted: boolean) => void | Promise<void>;
  /** Why this person cannot vote, such as "Sign in to vote". */
  voteReason?: string | undefined;
  selected?: boolean | undefined;
};

export function IdeaCard({ idea, onOpen, onVote, voteReason, selected }: IdeaCardProps) {
  const merged = idea.mergedInto !== undefined;
  const reason = merged ? `Merged into ${idea.mergedInto}. Vote there.` : voteReason;
  const comments = idea.comments ?? 0;
  return (
    <article
      className="part-box part-idea"
      data-selected={selected ? '' : undefined}
      data-merged={merged ? '' : undefined}
    >
      <VoteButton
        count={idea.votes}
        voted={idea.voted ?? false}
        label={idea.title}
        reason={reason}
        onVote={(voted) => onVote(idea.id, voted)}
      />
      <div>
        <h3>
          <button
            type="button"
            aria-current={selected || undefined}
            onClick={() => onOpen(idea.id)}
          >
            {idea.title}
          </button>
          {idea.isNew && <Tag tone="busy">New</Tag>}
        </h3>
        {idea.text && <p>{idea.text}</p>}
        <div className="part-idea-facts">
          {idea.status && (
            <span className="part-idea-status" data-tone={idea.status.tone ?? 'plain'}>
              {idea.status.label}
            </span>
          )}
          {merged && <span>Merged into {idea.mergedInto}</span>}
          {idea.category && <span>{idea.category}</span>}
          {idea.answered && (
            <span className="part-idea-answered">
              <Icon name="shield" />
              Official answer
            </span>
          )}
          <span className="part-idea-comments">
            <Icon name="chat" />
            {format.count(comments)}
            <span className="part-hidden">{comments === 1 ? 'comment' : 'comments'}</span>
          </span>
        </div>
      </div>
    </article>
  );
}

export type IdeaListProps = Omit<IdeaCardProps, 'idea' | 'selected' | 'voteReason'> & {
  ideas: Idea[];
  /** What the list holds, for screen readers. */
  label?: string | undefined;
  /** The id of the open idea. */
  selected?: string | undefined;
  voteReason?: ((idea: Idea) => string | undefined) | string | undefined;
  loading?: boolean | undefined;
  /** Why the list could not load. */
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
  emptyTitle?: string | undefined;
  emptyLine?: string | undefined;
  /** Shows "Show more" at the end. */
  onMore?: (() => void) | undefined;
};

export function IdeaList({
  ideas,
  label = 'Ideas',
  selected,
  voteReason,
  loading,
  problem,
  onRetry,
  emptyTitle = 'No ideas yet',
  emptyLine = 'The first idea starts the list.',
  onMore,
  onOpen,
  onVote,
}: IdeaListProps) {
  if (problem !== undefined) {
    return (
      <div className="part-panel part-ideas" role="alert">
        <EmptyState icon="warning" title={problem}>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </EmptyState>
      </div>
    );
  }
  if (loading && !ideas.length) {
    return (
      <div className="part-panel part-ideas">
        <Skeleton shape="rows" count={5} label={`Loading ${label.toLowerCase()}`} />
      </div>
    );
  }
  return (
    <div className="part-panel part-ideas" aria-busy={loading || undefined}>
      {!ideas.length ? (
        <EmptyState icon="inbox" title={emptyTitle} line={emptyLine} />
      ) : (
        <ul aria-label={label}>
          {ideas.map((idea) => (
            <li key={idea.id}>
              <IdeaCard
                idea={idea}
                onOpen={onOpen}
                onVote={onVote}
                selected={idea.id === selected}
                voteReason={typeof voteReason === 'function' ? voteReason(idea) : voteReason}
              />
            </li>
          ))}
        </ul>
      )}
      {onMore && (
        <div className="part-ideas-more">
          <Button quiet onClick={onMore}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}
