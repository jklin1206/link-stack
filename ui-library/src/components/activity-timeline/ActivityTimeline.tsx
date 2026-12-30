'use client';
import { useState, type ReactNode } from 'react';
import { activityKinds, type ActivityKind } from '../activity-composer/ActivityComposer';
import { Button, Icon, Problem, Tag } from '../../base/Controls';
import { dayOf } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import type { IconName } from '../../base/icons';
import { Menu } from '../menu/Menu';
import { IconButton } from '../icon-button/IconButton';
import { Skeleton } from '../skeleton/Skeleton';
import { useTasks } from '../../base/useTasks';
import { dateAt, sayClock, sayDayOf, type When } from '../../base/when';
import './ActivityTimeline.css';

export type TimelineEntry = {
  id: string;
  /** `change` is a change to the record, such as a new stage. It is one quiet line. */
  kind: ActivityKind | 'change';
  who: string;
  at: When;
  title?: string;
  text?: ReactNode;
  minutes?: number;
  outcome?: string;
  /** A meeting or task that was called off. */
  cancelled?: boolean;
};

export type ActivityTimelineProps = {
  entries: TimelineEntry[];
  /** With it, the text of a note, call, meeting or task can be changed. */
  onEdit?: (id: string, text: string) => void | Promise<void>;
  /** Return a function that brings it back, and the line offers Undo. */
  onDelete?: (id: string) => void | (() => void) | Promise<void | (() => void)>;
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
  now?: When;
  /** How many show before "Show older". With more than that, people can filter by kind. */
  most?: number;
};

const filters: { id: 'all' | TimelineEntry['kind']; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'note', label: 'Notes' },
  { id: 'call', label: 'Calls' },
  { id: 'meeting', label: 'Meetings' },
  { id: 'email', label: 'Emails' },
  { id: 'task', label: 'Tasks' },
  { id: 'change', label: 'Changes' },
];

const verbs: Record<ActivityKind, string> = {
  note: 'added a note',
  call: 'logged a call',
  meeting: 'logged a meeting',
  email: 'sent an email',
  task: 'added a task',
};

const planned: Partial<Record<ActivityKind, string>> = {
  call: 'planned a call',
  meeting: 'planned a meeting',
  task: 'planned a task',
};

function Entry({
  entry,
  isAhead,
  onEdit,
  onDelete,
}: {
  entry: TimelineEntry;
  isAhead: boolean;
  onEdit: ActivityTimelineProps['onEdit'];
  onDelete: ((entry: TimelineEntry) => void) | undefined;
}) {
  const [draft, setDraft] = useState<string>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const kind = entry.kind as ActivityKind;
  const canEdit = onEdit && typeof entry.text === 'string' && kind !== 'email';
  const save = () => {
    if (draft === undefined) return;
    if (draft.trim() === entry.text) return setDraft(undefined);
    void run(
      'save',
      () => onEdit!(entry.id, draft.trim()),
      () => setDraft(undefined),
    );
  };
  return (
    <div className="part-timeline-entry" data-cancelled={entry.cancelled ? '' : undefined}>
      <header>
        <p>
          <strong>{entry.who}</strong> {(isAhead && planned[kind]) || verbs[kind]}
        </p>
        {entry.cancelled && <Tag>Cancelled</Tag>}
        <time dateTime={dateAt(entry.at).toISOString()}>{sayClock(entry.at)}</time>
        {(canEdit || onDelete) && (
          <Menu
            align="end"
            items={[
              ...(canEdit
                ? [
                    {
                      label: 'Edit',
                      icon: 'edit' as IconName,
                      onPress: () => setDraft(entry.text as string),
                    },
                  ]
                : []),
              ...(onDelete
                ? [
                    {
                      label: 'Delete',
                      icon: 'trash' as IconName,
                      danger: true,
                      onPress: () => onDelete(entry),
                    },
                  ]
                : []),
            ]}
            trigger={<IconButton icon="more" label={`Change this ${entry.kind}`} />}
          />
        )}
      </header>
      {draft === undefined ? (
        (entry.title || entry.text || entry.outcome || entry.minutes) && (
          <div className="part-timeline-body">
            {entry.title && <strong>{entry.title}</strong>}
            {(entry.outcome || entry.minutes) && (
              <span className="part-timeline-facts">
                {entry.outcome && <Tag>{entry.outcome}</Tag>}
                {entry.minutes ? <span>{format.count(entry.minutes)} min</span> : null}
              </span>
            )}
            {entry.text && <div className="part-timeline-text">{entry.text}</div>}
          </div>
        )
      ) : (
        <div className="part-timeline-edit">
          <textarea
            aria-label="Edit the text"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just chosen Edit.
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setDraft(undefined);
              }
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                save();
              }
            }}
          />
          {failure('save') && <Problem>{failure('save')}</Problem>}
          <div>
            <Button quiet onClick={() => setDraft(undefined)}>
              Cancel
            </Button>
            <Button busy={isBusy('save')} disabled={!draft.trim()} onClick={save}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

type Gone = { entry: TimelineEntry; undo: () => void };

/** What happened with one record, the newest first. It can be filtered, changed and taken back. */
export function ActivityTimeline({
  entries,
  onEdit,
  onDelete,
  loading,
  problem,
  onRetry,
  now,
  most = 12,
}: ActivityTimelineProps) {
  const [filter, setFilter] = useState<'all' | TimelineEntry['kind']>('all');
  const [limit, setLimit] = useState(most);
  const [gone, setGone] = useState<Gone[]>([]);
  const [canFilter, setCanFilter] = useState(false);
  const { failure, run } = useTasks({ forgets: true });
  const [started] = useState(() => new Date());

  if (loading) {
    return (
      <div className="part-box part-history">
        <Skeleton shape="rows" count={4} label="Loading the activity" />
      </div>
    );
  }
  if (problem) {
    return (
      <div className="part-box part-history">
        <EmptyState icon="warning" title="The activity did not load" line={problem}>
          {onRetry && (
            <Button quiet icon="retry" onClick={onRetry}>
              Try again
            </Button>
          )}
        </EmptyState>
      </div>
    );
  }

  const remove = (entry: TimelineEntry) =>
    void run('delete', async () => {
      const result = onDelete!(entry.id);
      const undo = result instanceof Promise ? await result : result;
      if (undo) setGone((old) => [...old, { entry, undo }]);
    });
  const back = new Set(entries.map((each) => each.id));
  const everything = [
    ...entries.map((entry) => ({ entry, undo: undefined as (() => void) | undefined })),
    ...gone.filter((each) => !back.has(each.entry.id)),
  ].sort((a, b) => dateAt(b.entry.at).getTime() - dateAt(a.entry.at).getTime());
  const matching = everything.filter(({ entry }) => filter === 'all' || entry.kind === filter);
  const shown = matching.slice(0, limit);
  const isLong = everything.length > most;
  if (isLong && !canFilter) setCanFilter(true);

  const rows: ReactNode[] = [];
  let day = '';
  const today = dayOf(dateAt(now ?? started));
  for (const { entry, undo } of shown) {
    const its = dayOf(dateAt(entry.at));
    if (its !== day) {
      day = its;
      rows.push(
        <li key={`day ${its}`} className="part-timeline-day">
          {its > today && 'Coming up · '}
          {sayDayOf(entry.at, now)}
        </li>,
      );
    }
    rows.push(
      <li key={entry.id} data-kind={entry.kind}>
        <span className="part-timeline-mark" aria-hidden="true">
          <Icon name={entry.kind === 'change' ? 'retry' : activityKinds[entry.kind].icon} />
        </span>
        {undo ? (
          <p className="part-timeline-gone" role="status">
            {entry.kind === 'change' ? 'Entry' : activityKinds[entry.kind].label} deleted
            <button
              type="button"
              onClick={() => {
                undo();
                setGone((old) => old.filter((each) => each.entry.id !== entry.id));
              }}
            >
              Undo
            </button>
          </p>
        ) : entry.kind === 'change' ? (
          <p className="part-timeline-change">
            <span>
              {entry.who} {entry.title}
              {entry.text}
            </span>
            <time dateTime={dateAt(entry.at).toISOString()}>{sayClock(entry.at)}</time>
          </p>
        ) : (
          <Entry
            entry={entry}
            isAhead={dateAt(entry.at) > dateAt(now ?? started)}
            onEdit={onEdit}
            onDelete={onDelete ? remove : undefined}
          />
        )}
      </li>,
    );
  }

  return (
    <div className="part-box part-history">
      {canFilter && (
        <div className="part-timeline-filters" role="group" aria-label="Show">
          {filters.map((each) => {
            const count = entries.filter((entry) => entry.kind === each.id).length;
            if (each.id !== 'all' && !count) return null;
            return (
              <button
                key={each.id}
                type="button"
                aria-pressed={filter === each.id}
                onClick={() => {
                  setFilter(each.id);
                  setLimit(most);
                }}
              >
                {each.label}
                {each.id !== 'all' && <span>{format.count(count)}</span>}
              </button>
            );
          })}
          <span className="part-timeline-order">Newest first</span>
        </div>
      )}
      {failure('delete') && <Problem>{failure('delete')}</Problem>}
      {rows.length === 0 ? (
        <EmptyState
          icon="clock"
          title="No activity yet"
          line="Notes, calls and emails show here as they happen."
        />
      ) : (
        <ol>{rows}</ol>
      )}
      {matching.length > shown.length && (
        <Button quiet onClick={() => setLimit(limit + most)}>
          Show older ({format.count(matching.length - shown.length)})
        </Button>
      )}
    </div>
  );
}
