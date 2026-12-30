'use client';
import { Icon } from '../../base/Controls';
import { format } from '../format/format';
import type { IconName } from '../../base/icons';
import '../../base/keyboard';
import '../../base/base.css';
import { Menu } from '../menu/Menu';
import { RollingNumber } from '../rolling-number/RollingNumber';
import { useInstant } from '../../base/useInstant';
import { Tooltip } from '../tooltip/Tooltip';
import './Reactions.css';

export type Reaction = {
  id: string;
  /** Such as "Helpful". Screen readers say it, and the menu shows it. */
  label: string;
  icon: IconName;
  /** All of them, with this person's when `mine`. */
  count: number;
  mine?: boolean | undefined;
};

export type ReactionsProps = {
  reactions: Reaction[];
  onReact: (id: string, mine: boolean) => void | Promise<void>;
  /** Shows only those in use, and the others behind a button. */
  addable?: boolean | undefined;
  /** What they are about, for screen readers. */
  label?: string | undefined;
};

function One({ reaction, onReact }: { reaction: Reaction; onReact: ReactionsProps['onReact'] }) {
  const mine = reaction.mine ?? false;
  const vote = useInstant(mine, (next) => onReact(reaction.id, next));
  const count = reaction.count + Number(vote.shown) - Number(mine);
  return (
    <li>
      <Tooltip text={vote.failure ?? reaction.label}>
        <button
          type="button"
          aria-pressed={vote.shown}
          aria-label={`${reaction.label}, ${format.count(count)}`}

          data-failed={vote.failure ? '' : undefined}
          onClick={vote.toggle}
        >
          <Icon name={reaction.icon} />
          {count > 0 && <RollingNumber value={count} />}
        </button>
      </Tooltip>
      {vote.failure && (
        <span className="part-hidden" role="alert">
          {vote.failure}
        </span>
      )}
    </li>
  );
}

export function Reactions({ reactions, onReact, addable, label = 'Reactions' }: ReactionsProps) {
  const shown = addable ? reactions.filter((each) => each.count > 0 || each.mine) : reactions;
  const rest = reactions.filter((each) => !shown.includes(each));
  return (
    <ul className="part-box part-reactions" aria-label={label}>
      {shown.map((reaction) => (
        <One key={reaction.id} reaction={reaction} onReact={onReact} />
      ))}
      {rest.length > 0 && (
        <li>
          <Menu
            trigger={
              <button type="button" aria-label="Add a reaction">
                <Icon name="smile" />
                <Icon name="add" />
              </button>
            }
            items={rest.map((each) => ({
              label: each.label,
              icon: each.icon,
              onPress: () => void onReact(each.id, true),
            }))}
          />
        </li>
      )}
    </ul>
  );
}
