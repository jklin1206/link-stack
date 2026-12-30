'use client';
import { Button, Icon, Status } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { useTasks } from '../../base/useTasks';
import './BulkResult.css';

export type BulkResultProps = {
  /** What worked, in the past tense, such as "38 orders sent". */
  done: string;
  /** The ones that did not, each with its own reason. */
  failed: { id: string; name: string; why: string }[];
  /** Tries only the failed ones again. */
  onRetry?: (ids: string[]) => void | Promise<void>;
  onOpen?: (id: string) => void;
  onDismiss: () => void;
};

const shown = 5;

export function BulkResult({ done, failed, onRetry, onOpen, onDismiss }: BulkResultProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const count = failed.length;
  return (
    <section className="part-panel part-bulk-result" aria-label="Result">
      <div className="part-top">
        <Icon name={count ? 'warning' : 'check'} />
        <strong role="status">
          {done}
          {count > 0 && `, ${count} not`}
        </strong>
        <IconButton icon="cross" label="Dismiss" onClick={onDismiss} />
      </div>
      {count > 0 && (
        <ul>
          {failed.slice(0, shown).map(({ id, name, why }) => (
            <li key={id}>
              {onOpen ? (
                <button type="button" onClick={() => onOpen(id)}>
                  {name}
                </button>
              ) : (
                <strong>{name}</strong>
              )}
              <span>{why}</span>
            </li>
          ))}
        </ul>
      )}
      {count > 0 && (onRetry || count > shown) && (
        <div className="part-end">
          <Status problem={failure('retry')}>{count > shown && `And ${count - shown} more`}</Status>
          {onRetry && (
            <Button
              quiet
              once
              busy={isBusy('retry')}
              onClick={() => run('retry', () => onRetry(failed.map(({ id }) => id)))}
            >
              Try {count} again
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
