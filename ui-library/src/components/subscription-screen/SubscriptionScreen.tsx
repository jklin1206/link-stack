'use client';
import type { AppFrameProps } from '../app-frame/AppFrame';
import { Avatar } from '../avatar/Avatar';
import { Button, Problem, Tag, type Tone } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { IconButton } from '../icon-button/IconButton';
import { Menu, type MenuEntry } from '../menu/Menu';
import { Notice } from '../notice/Notice';
import { ScreenFrame } from '../../base/ScreenFrame';
import { Skeleton } from '../skeleton/Skeleton';
import { TopBar } from '../top-bar/TopBar';
import { useTasks } from '../../base/useTasks';
import './SubscriptionScreen.css';

export type SubscriptionState = 'active' | 'trial' | 'paused' | 'ending' | 'failed';
export type Subscription = {
  id: string;
  name: string;
  /** Such as "Team, 12 seats". */
  line: string;
  /** Such as "$480". */
  price: string;
  /** Such as "a month". */
  per: string;
  state: SubscriptionState;
  /** The day that matters for the state: renews, trial ends, stops, or was declined. */
  date: string;
};

const says: Record<SubscriptionState, { tag: string; tone: Tone; date: string }> = {
  active: { tag: 'Active', tone: 'ok', date: 'Renews' },
  trial: { tag: 'Trial', tone: 'busy', date: 'Trial ends' },
  paused: { tag: 'Paused', tone: 'plain', date: 'Starts again' },
  ending: { tag: 'Ending', tone: 'you', date: 'Works until' },
  failed: { tag: 'Payment failed', tone: 'bad', date: 'Declined' },
};

export type SubscriptionRowProps = Subscription & {
  /** Behind the dots. */
  actions?: MenuEntry[] | undefined;
  /** The one thing its state asks for, such as "Resume". */
  main?: { label: string; onPress: () => void | Promise<void> } | undefined;
};

export function SubscriptionRow({ actions, main, ...each }: SubscriptionRowProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const say = says[each.state];
  return (
    <li className="part-sub">
      <Avatar name={each.name} />
      <div className="part-sub-name">
        <strong>{each.name}</strong>
        <span>{each.line}</span>
        {failure('main') && <Problem>{failure('main')}</Problem>}
      </div>
      <div className="part-sub-state">
        <Tag tone={say.tone}>{say.tag}</Tag>
        <span>
          {say.date} {each.date}
        </span>
      </div>
      <div className="part-sub-price">
        <strong>{each.price}</strong>
        <span>{each.per}</span>
      </div>
      <div className="part-sub-act">
        {main && (
          <Button quiet busy={isBusy('main')} onClick={() => run('main', main.onPress)}>
            {main.label}
          </Button>
        )}
        {actions && (
          <Menu
            align="end"
            trigger={<IconButton icon="more" label={`More for ${each.name}`} />}
            items={actions}
          />
        )}
      </div>
    </li>
  );
}

export type SubscriptionScreenProps = {
  menu?: AppFrameProps['menu'] | undefined;
  title?: string | undefined;
  subscriptions: Subscription[];
  onChange: (id: string) => void;
  onCancel: (id: string) => void;
  onResume: (id: string) => void | Promise<void>;
  /** For one whose payment failed. */
  onFix: (id: string) => void;
  onNew?: (() => void) | undefined;
  loading?: boolean | undefined;
  problem?: { text: string; onRetry: () => void | Promise<void> } | undefined;
};

export function SubscriptionScreen({
  menu,
  title = 'Subscriptions',
  subscriptions,
  onChange,
  onCancel,
  onResume,
  onFix,
  onNew,
  loading,
  problem,
}: SubscriptionScreenProps) {
  const failed = subscriptions.filter((each) => each.state === 'failed');
  return (
    <ScreenFrame menu={menu} width="normal">
      <TopBar title={title}>
        {onNew && (
          <Button icon="add" onClick={onNew}>
            New subscription
          </Button>
        )}
      </TopBar>
      {!loading && !problem && failed.length > 0 && (
        <Notice
          tone="bad"
          title={`The payment for ${failed[0]!.name} failed.`}
          action={{ label: 'Fix payment', onPress: () => onFix(failed[0]!.id) }}
        >
          It stops soon unless the card is changed.
        </Notice>
      )}
      {problem ? (
        <Notice
          tone="bad"
          title={problem.text}
          action={{ label: 'Try again', onPress: problem.onRetry }}
        />
      ) : loading ? (
        <Skeleton shape="rows" count={4} label="Loading subscriptions" />
      ) : subscriptions.length === 0 ? (
        <EmptyState icon="receipt" title="No subscriptions yet">
          {onNew && <Button onClick={onNew}>Add one</Button>}
        </EmptyState>
      ) : (
        <ul className="part-panel part-subs" aria-label={title}>
          {subscriptions.map((each) => (
            <SubscriptionRow
              key={each.id}
              {...each}
              main={
                each.state === 'paused' || each.state === 'ending'
                  ? { label: 'Resume', onPress: () => onResume(each.id) }
                  : each.state === 'failed'
                    ? { label: 'Fix payment', onPress: () => onFix(each.id) }
                    : undefined
              }
              actions={[
                { label: 'Change plan', onPress: () => onChange(each.id) },
                ...(each.state === 'ending'
                  ? []
                  : [
                      {
                        label: 'Cancel subscription',
                        danger: true,
                        onPress: () => onCancel(each.id),
                      },
                    ]),
              ]}
            />
          ))}
        </ul>
      )}
    </ScreenFrame>
  );
}
