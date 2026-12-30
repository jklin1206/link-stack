'use client';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Tag, type Tone } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { FactList, type Fact } from '../fact-list/FactList';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import { RelatedList, type RelatedListProps } from '../related-list/RelatedList';
import { Skeleton } from '../skeleton/Skeleton';
import { Swap, type SwapProps } from '../swap/Swap';
import { TagPicker, type TagPickerProps } from '../tag-picker/TagPicker';
import { Timeline, type TimelineProps } from '../timeline/Timeline';
import './PersonPanel.css';

export type PersonPanelProps = {
  /** A person or a company. */
  name: string;
  src?: string;
  /** Under the name, such as "Head of operations at Fern & Co". */
  line?: string;
  plan?: { text: string; tone?: Tone };
  /** Ways to reach them. A press on the copy button copies the value. */
  contacts?: { icon: IconName; value: string; href?: string }[];
  /** One or two figures that matter, such as what they pay. */
  figures?: { label: string; value: string }[];
  facts?: Fact[];
  tags?: Pick<TagPickerProps, 'tags' | 'value' | 'onChange' | 'onCreate'>;
  /** Other conversations, deals or contacts. */
  lists?: RelatedListProps[];
  /** What happened with them. */
  history?: TimelineProps['events'];
  /** The way to who was here before, after a link inside the panel. */
  back?: { label: string; onPress: () => void } | undefined;
  /** Which way the person went. */
  direction?: SwapProps['direction'];
  actions?: { label: string; icon?: IconName; onPress: () => void }[];
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
};

export function PersonPanel(props: PersonPanelProps) {
  return (
    <Swap
      place={props.name}
      ready={!props.loading}
      direction={props.direction}
      focus="inside"
      label="Loading the customer"
    >
      <Person {...props} />
    </Swap>
  );
}

function Person({
  name,
  src,
  line,
  plan,
  contacts = [],
  figures = [],
  facts = [],
  tags,
  lists = [],
  history = [],
  back,
  actions = [],
  loading,
  problem,
  onRetry,
}: PersonPanelProps) {
  if (loading) {
    return (
      <div className="part-box part-person">
        <Skeleton shape="rows" count={1} label="Loading the customer" />
        <Skeleton count={5} />
      </div>
    );
  }
  if (problem) {
    return (
      <div className="part-box part-person">
        <EmptyState icon="warning" title="The customer did not load" line={problem}>
          {onRetry && (
            <Button quiet icon="retry" onClick={onRetry}>
              Try again
            </Button>
          )}
        </EmptyState>
      </div>
    );
  }
  return (
    <div className="part-box part-person">
      {back && (
        <button type="button" className="part-person-back" onClick={back.onPress}>
          <Icon name="arrowLeft" />
          {back.label}
        </button>
      )}
      <header>
        <Avatar name={name} size="large" {...(src && { src })} />
        <div>
          <h2>{name}</h2>
          {line && <p>{line}</p>}
          {plan && <Tag tone={plan.tone}>{plan.text}</Tag>}
        </div>
      </header>
      {actions.length > 0 && (
        <div className="part-person-actions">
          {actions.map((action) => (
            <Button key={action.label} quiet icon={action.icon} onClick={action.onPress}>
              {action.label}
            </Button>
          ))}
        </div>
      )}
      {contacts.length > 0 && (
        <ul className="part-person-contacts" aria-label="Contact">
          {contacts.map((each) => (
            <li key={each.value}>
              <Icon name={each.icon} />
              {each.href ? <a href={each.href}>{each.value}</a> : <span>{each.value}</span>}
              <IconButton
                icon="copy"
                label={`Copy ${each.value}`}
                onClick={() => void navigator.clipboard?.writeText(each.value)}
              />
            </li>
          ))}
        </ul>
      )}
      {figures.length > 0 && (
        <dl className="part-person-figures">
          {figures.map((each) => (
            <div key={each.label}>
              <dt>{each.label}</dt>
              <dd>{each.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {tags && <TagPicker look="inline" {...tags} />}
      {facts.length > 0 && <FactList facts={facts} label={`About ${name}`} />}
      {lists.map((list) => (
        <RelatedList key={list.title} {...list} />
      ))}
      {history.length > 0 && (
        <section className="part-person-history" aria-label="History">
          <h3>History</h3>
          <Timeline events={history} />
        </section>
      )}
    </div>
  );
}
