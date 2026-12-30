'use client';
import { useState } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './Changes.css';

export type Change = {
  id: string;
  /** What changes, such as "Supplier". */
  field: string;
  /** The value now. Leave it out when there is none. */
  from?: string;
  to: string;
};

export type ChangesProps = {
  changes: Change[];
  /** The ids that are applied. Leave it out until the person applies them. */
  applied?: string[] | undefined;
  /** Gets the ids that the person kept. Save them, then set `applied`. */
  onApply: (ids: string[]) => void | Promise<void>;
  /** Puts the old values back, then clears `applied`. */
  onUndo?: () => void | Promise<void>;
  /** Refuses all of them. With it, there is a Dismiss button. */
  onDismiss?: () => void | Promise<void>;
  title?: string;
  appliedTitle?: string;
};

export function Changes({
  changes,
  applied,
  onApply,
  onUndo,
  onDismiss,
  title = 'Suggested changes',
  appliedTitle = 'Changes applied',
}: ChangesProps) {
  const [refused, setRefused] = useState<readonly string[]>([]);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const kept = changes.filter((change) => !refused.includes(change.id)).map(({ id }) => id);
  const chosen = applied ?? kept;
  const task = applied ? 'undo' : 'apply';
  const problem = failure(task) ?? failure('dismiss');
  const isWaiting = isBusy(task) || isBusy('dismiss');
  const count = applied
    ? `${applied.length} applied`
    : `${kept.length} of ${changes.length} chosen`;

  const toggle = (id: string) =>
    setRefused((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  return (
    <div className="part-panel part-changes" data-applied={applied ? '' : undefined}>
      <div className="part-top">
        <strong>{applied ? appliedTitle : title}</strong>
      </div>
      {changes.map(({ id, field, from = 'Not set', to }) => {
        const isOn = chosen.includes(id);
        return (
          <label key={id} className="part-row" data-off={isOn ? undefined : ''}>
            {!applied && (
              <span className="part-tick">
                <input
                  type="checkbox"
                  checked={isOn}
                  disabled={isWaiting}
                  aria-label={`Change ${field} from ${from} to ${to}`}
                  onChange={() => toggle(id)}
                />
                <Icon name="check" />
              </span>
            )}
            <span>{field}</span>
            <span className="part-was">{!applied && isOn && <del>{from}</del>}</span>
            <span className="part-new">{isOn ? to : from}</span>
          </label>
        );
      })}
      {changes.length === 0 && <p className="part-empty">Nothing to change.</p>}
      {changes.length > 0 && (
        <div className="part-end">
          <Status problem={problem}>{count}</Status>
          {!applied && onDismiss && (
            <Button
              once
              quiet
              disabled={isBusy('apply')}
              busy={isBusy('dismiss')}
              onClick={() => run('dismiss', onDismiss)}
            >
              Dismiss
            </Button>
          )}
          {applied ? (
            onUndo && (
              <Button
                key="action"
                once
                quiet
                busy={isBusy('undo')}
                onClick={() => run('undo', onUndo)}
              >
                Undo
              </Button>
            )
          ) : (
            <Button
              key="action"
              once
              disabled={kept.length === 0 || isBusy('dismiss')}
              busy={isBusy('apply')}
              onClick={() => run('apply', () => onApply(kept))}
            >
              Apply
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
