'use client';
import { type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { AvatarGroup } from '../avatar-group/AvatarGroup';
import { Comments, type CommentsProps } from '../comments/Comments';
import { Button, Icon, Tag } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/base.css';
import type { Idea, IdeaStatus } from '../idea-list/IdeaCard';
import { Skeleton } from '../skeleton/Skeleton';
import { Swap, type SwapProps } from '../swap/Swap';
import { Timeline } from '../timeline/Timeline';
import { useInstant } from '../../base/useInstant';
import { VoteButton } from '../vote-button/VoteButton';
import './IdeaScreen.css';

export type IdeaStep = {
  id: string;
  status: IdeaStatus;
  date: string;
  /** Why it changed, in a sentence. */
  note?: string | undefined;
};

export type IdeaScreenProps = {
  idea?: Idea | undefined;
  onVote: (id: string, voted: boolean) => void | Promise<void>;
  voteReason?: string | undefined;
  back?: { label: string; onPress: () => void } | undefined;
  author?: { name: string; src?: string } | undefined;
  /** The whole text. Plain text keeps its paragraphs. */
  story?: ReactNode;
  /** What the team says. */
  answer?: { who: string; role?: string; text: ReactNode; date: string } | undefined;
  /** How the status changed, the newest first. */
  history?: IdeaStep[] | undefined;
  comments?: CommentsProps | undefined;
  followers?: { name: string; src?: string }[] | undefined;
  following?: boolean | undefined;
  /** Without it, there is no "Follow". */
  onFollow?: ((follow: boolean) => void | Promise<void>) | undefined;
  /** Short facts for the side, such as the category. */
  facts?: { name: string; value: ReactNode }[] | undefined;
  /** More for the side, such as related ideas. */
  aside?: ReactNode;
  /** While it is true, the idea before stays on screen. */
  loading?: boolean | undefined;
  /** Which way the person went, such as `back` for the idea they came from. */
  direction?: SwapProps['direction'];
  /** What a comment does, shown before it is written, such as "Public. 7 followers get an email." */
  commentNote?: string | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
};

function Follow({
  following,
  onFollow,
}: {
  following: boolean;
  onFollow: (follow: boolean) => void | Promise<void>;
}) {
  const follow = useInstant(following, onFollow);
  return (
    <>
      <Button
        quiet
        aria-pressed={follow.shown}
        icon={follow.shown ? 'check' : 'bell'}
        onClick={follow.toggle}
      >
        {follow.shown ? 'Following' : 'Follow'}
      </Button>
      {follow.failure && <span role="alert">{follow.failure}</span>}
    </>
  );
}

export function IdeaScreen(props: IdeaScreenProps) {
  return (
    <Swap
      place={props.idea?.id ?? ''}
      ready={!props.loading}
      direction={props.direction}
      label="Loading the idea"
    >
      <Page {...props} />
    </Swap>
  );
}

function Page(props: IdeaScreenProps) {
  const { idea, back, author, story, answer, history, comments, followers = [], facts } = props;
  const { following = false, onFollow, aside, loading, problem, onRetry } = props;
  const backButton = back && (
    <button type="button" className="part-idea-back" onClick={back.onPress}>
      <Icon name="arrowLeft" />
      {back.label}
    </button>
  );

  if (!idea || problem !== undefined) {
    return (
      <div className="part-box part-idea-page">
        {backButton}
        {problem !== undefined ? (
          <div role="alert">
            <EmptyState icon="warning" title={problem}>
              {onRetry && <Button onClick={onRetry}>Try again</Button>}
            </EmptyState>
          </div>
        ) : loading ? (
          <Skeleton count={6} label="Loading the idea" />
        ) : (
          <EmptyState icon="search" title="Idea not found" line="It may have been removed." />
        )}
      </div>
    );
  }

  const count = (comments?.comments ?? []).reduce(
    (sum, each) => sum + 1 + (each.replies?.length ?? 0),
    0,
  );
  const merged = idea.mergedInto !== undefined;
  return (
    <article className="part-box part-idea-page">
      {backButton}
      <div className="part-idea-grid">
        <div className="part-idea-main">
          <header>
            <h1>{idea.title}</h1>
            <div className="part-idea-byline">
              {author && (
                <span>
                  <Avatar {...author} size="small" />
                  {author.name}
                </span>
              )}
              {idea.created && <span>{format.date(idea.created)}</span>}
              {idea.status && <Tag tone={idea.status.tone}>{idea.status.label}</Tag>}
              {idea.category && <span>{idea.category}</span>}
            </div>
          </header>
          <div className="part-idea-vote">
            <VoteButton
              layout="wide"
              count={idea.votes}
              voted={idea.voted ?? false}
              label={idea.title}
              reason={merged ? `Merged into ${idea.mergedInto}. Vote there.` : props.voteReason}
              onVote={(voted) => props.onVote(idea.id, voted)}
            />
          </div>
          {merged && (
            <p className="part-idea-merged">
              <Icon name="info" />
              This idea is now part of “{idea.mergedInto}”.
            </p>
          )}
          {story && <div className="part-idea-story">{story}</div>}
          {answer && (
            <section className="part-idea-answer" aria-label="Official answer">
              <div>
                <Avatar name={answer.who} />
                <span className="part-idea-who">
                  <strong>{answer.who}</strong>
                  <span>
                    {answer.role && `${answer.role} · `}
                    {format.date(answer.date)}
                  </span>
                </span>
                <Tag tone="ok">Official answer</Tag>
              </div>
              <div>{answer.text}</div>
            </section>
          )}
          {history && history.length > 0 && (
            <section aria-label="Progress">
              <h2>Progress</h2>
              <Timeline
                events={history.map((step) => ({
                  id: step.id,
                  title: step.status.label,
                  time: format.date(step.date),
                  tone: step.status.tone ?? 'plain',
                  line: step.note,
                }))}
              />
            </section>
          )}
          {comments && (
            <section aria-label="Discussion">
              <h2>
                {format.plural(count, { one: '# comment', other: '# comments', none: 'Comments' })}
              </h2>
              {props.commentNote && <p className="part-idea-note">{props.commentNote}</p>}
              <Comments {...comments} />
            </section>
          )}
        </div>
        <aside>
          {onFollow && (
            <div className="part-idea-follow">
              <Follow following={following} onFollow={onFollow} />
              {followers.length > 0 && (
                <div>
                  <AvatarGroup people={followers} max={5} />
                  <span>
                    {format.plural(followers.length, { one: '# follows', other: '# follow' })}
                  </span>
                </div>
              )}
            </div>
          )}
          {facts && facts.length > 0 && (
            <dl>
              {facts.map((fact) => (
                <div key={fact.name}>
                  <dt>{fact.name}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {aside}
        </aside>
      </div>
    </article>
  );
}
