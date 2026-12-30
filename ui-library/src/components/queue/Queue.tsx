'use client';
import { Fragment } from 'react';
import { Button, Problem, Tag, type Tone } from '../../base/Controls';
import { Glide } from '../../base/Glide';
import { useTasks } from '../../base/useTasks';
import './Queue.css';

export type QueueItem = {
  id: string;
  name: string;
  /** The state in one to three words, such as "Ready" or "Due Dec 28". */
  status: string;
  tone?: Tone;
  /** A formatted amount, date or count. */
  value?: string;
  /** The one decision for this item. `quiet` is for steps back, such as "Undo". */
  action?: { label: string; quiet?: boolean };
};

export type QueueProps = {
  /** Put the group that waits for the person first. A group without items is hidden. */
  groups: { name: string; items: QueueItem[] }[];
  /** Move the item to its new group here. A promise shows a spinner.
   *  Throw `Failure` from `useTasks` to say why it failed; the row shows it, and the button stays. */
  onAction: (id: string) => void | Promise<void>;
  /** Opens the detail page. With it, each name is a button. */
  onOpen?: (id: string) => void;
  /** The name of the list for screen readers. */
  label?: string;
  empty?: string;
  loading?: boolean;
  /** Set when the list could not load. */
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

export function Queue({
  groups,
  onAction,
  onOpen,
  label = 'Queue',
  empty = 'Nothing needs you.',
  loading,
  problem,
}: QueueProps) {
  const { isBusy, failure, run } = useTasks();
  const shown = groups.filter((group) => group.items.length > 0);

  if (problem) {
    return (
      <div className="part-panel part-queue">
        <div className="part-end">
          <span role="alert">{problem.text}</span>
          <Button quiet once busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
            Try again
          </Button>
        </div>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="part-panel part-queue" aria-busy="true" aria-label="Loading">
        {[52, 38, 44].map((width) => (
          <div key={width} className="part-ghost">
            <span style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="part-panel part-queue">
      {shown.length === 0 && <p className="part-empty">{empty}</p>}
      <Glide className="part-rows" label={label}>
        {shown.map((group) => (
          <Fragment key={group.name}>
            <li className="part-band" data-row={`group ${group.name}`}>
              <strong>{group.name}</strong> <span>{group.items.length}</span>
            </li>
            {group.items.map((item) => (
              <li key={item.id} className="part-row" data-row={`item ${item.id}`}>
                {onOpen ? (
                  <button type="button" className="part-name" onClick={() => onOpen(item.id)}>
                    {item.name}
                  </button>
                ) : (
                  <span className="part-name">{item.name}</span>
                )}
                <Tag tone={item.tone}>{item.status}</Tag>
                <span className="part-value">{item.value}</span>
                {item.action && (
                  <Button
                    once
                    quiet={item.action.quiet}
                    busy={isBusy(item.id)}
                    aria-label={`${item.action.label} ${item.name}`}
                    onClick={() => run(item.id, () => onAction(item.id))}
                  >
                    {item.action.label}
                  </Button>
                )}
                {failure(item.id) && <Problem>{failure(item.id)}</Problem>}
              </li>
            ))}
          </Fragment>
        ))}
      </Glide>
    </div>
  );
}
