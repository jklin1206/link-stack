'use client';
import { Button, Icon, Status } from '../../base/Controls';
import { Popover } from '../popover/Popover';
import { useTasks } from '../../base/useTasks';
import './AgentTable.css';

export type AgentTableProps = {
  label: string;
  columns: { id: string; name: string; number?: boolean }[];
  rows: { id: string; cells: Record<string, string> }[];
  /** What the agent filled in or changed. `from` is the old value. */
  edits: { row: string; column: string; from?: string; why?: string }[];
  /** Keeps everything the agent did. */
  onKeep: () => void | Promise<void>;
  /** Puts one old value back. */
  onRevert: (row: string, column: string) => void | Promise<void>;
};

export function AgentTable({ label, columns, rows, edits, onKeep, onRevert }: AgentTableProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const count = `${edits.length} ${edits.length === 1 ? 'cell' : 'cells'} from the agent`;
  return (
    <div className="part-panel part-agent-table">
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it. */}
      <div className="part-scroll" tabIndex={0} role="region" aria-label={label}>
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.id} scope="col" data-number={column.number ? '' : undefined}>
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => {
                  const edit = edits.find(
                    (each) => each.row === row.id && each.column === column.id,
                  );
                  const value = row.cells[column.id];
                  return (
                    <td
                      key={column.id}
                      data-number={column.number ? '' : undefined}
                      data-edit={edit ? '' : undefined}
                    >
                      {edit ? (
                        <span>
                          {edit.from && <del>{edit.from}</del>}{' '}
                          {edit.why ? (
                            <Popover
                              title="Why"
                              trigger={
                                <button
                                  type="button"
                                  className="part-why"
                                  aria-label={`${value ?? 'Empty'}. Why?`}
                                >
                                  {value}
                                </button>
                              }
                            >
                              {edit.why}
                            </Popover>
                          ) : (
                            value
                          )}
                          <button
                            type="button"
                            className="part-back"
                            aria-label={`Put back ${column.name}: ${edit.from ?? 'empty'}`}
                            onClick={() => run('edit', () => onRevert(row.id, column.id))}
                          >
                            <Icon name="undo" />
                          </button>
                        </span>
                      ) : (
                        (value ?? '–')
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="part-end">
        <Status problem={failure('edit') ?? failure('keep')}>
          {edits.length ? count : 'Everything is kept.'}
        </Status>
        {edits.length > 0 && (
          <Button once busy={isBusy('keep')} onClick={() => run('keep', onKeep)}>
            Keep all
          </Button>
        )}
      </div>
    </div>
  );
}
