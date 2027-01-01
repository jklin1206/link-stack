'use client';
import { useId } from 'react';
import { SwapIcon } from '../../base/Controls';
import { format } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import { RollingNumber } from '../rolling-number/RollingNumber';
import { Tooltip } from '../tooltip/Tooltip';
import { useInstant } from '../../base/useInstant';
import './VoteButton.css';

export type VoteButtonProps = {
  /** All votes, with this person's when `voted`. */
  count: number;
  voted: boolean;
  /** It shows at once. When it fails, the old value comes back and says so. */
  onVote: (voted: boolean) => void | Promise<void>;
  /** What the vote is for, such as the title of the idea. Screen readers say it. */
  label: string;
  /** `stack` stands beside a title. `row` sits in a line. `wide` is the main button of a page. */
  layout?: 'stack' | 'row' | 'wide' | undefined;
  /** Why this person cannot vote, such as "Sign in to vote". */
  reason?: string | undefined;
};

export function VoteButton(props: VoteButtonProps) {
  const { count, voted, onVote, label, layout = 'stack', reason } = props;
  const vote = useInstant(voted, onVote);
  const shown = count + Number(vote.shown) - Number(voted);
  const reasonId = useId();
  // Room for one more vote, so the width never changes under the finger.
  const room = format.count(count + 1).length;
  const button = (
    <button
      type="button"
      className="part-box part-vote"
      data-layout={layout}
      aria-pressed={vote.shown}
      aria-disabled={reason !== undefined || undefined}
      aria-label={`Vote for ${label}, ${format.plural(shown, { one: '# vote', other: '# votes' })}`}
      {...(reason !== undefined && { 'aria-describedby': reasonId })}
      onClick={(event) => {
        event.stopPropagation();
        if (reason === undefined) vote.toggle();
      }}
    >
      <SwapIcon name={vote.shown && layout !== 'stack' ? 'check' : 'chevronUp'} />
      {layout === 'wide' && (
        <span className="part-vote-word" data-keep="Upvote">
          {vote.shown ? 'Voted' : 'Upvote'}
        </span>
      )}
      <span className="part-vote-count" style={{ minWidth: `${room}ch` }}>
        <RollingNumber value={shown} />
      </span>
      {reason !== undefined && (
        <span hidden id={reasonId}>
          {reason}
        </span>
      )}
    </button>
  );
  return (
    <span className="part-vote-box" data-layout={layout}>
      <Tooltip text={reason ?? ''} off={reason === undefined} onPress>
        {button}
      </Tooltip>
      {vote.failure && (
        <span className="part-vote-failed" role="alert">
          {vote.failure}
        </span>
      )}
    </span>
  );
}
