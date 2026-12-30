'use client';
import type { ReactNode } from 'react';
import { Button, Problem, Tag } from '../../base/Controls';
import { useEdges } from '../../base/useEdges';
import { useTasks } from '../../base/useTasks';
import './CompareTable.css';

export type CompareTableProps = {
  label: string;
  /** Two to four choices. */
  choices: { id: string; name: string; best?: boolean }[];
  /**
   * The facts, most important first. `best` marks the better values. A narrow table shows one block
   * for each choice, with the first fact beside its name. `plain` leaves out a fact's name there,
   * when the value says what it is.
   */
  rows: { name: string; values: Record<string, ReactNode>; best?: string[]; plain?: boolean }[];
  onChoose: (id: string) => void | Promise<void>;
  chosen?: string | undefined;
};

export function CompareTable({ label, choices, rows, onChoose, chosen }: CompareTableProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const box = useEdges();
  const button = (choice: CompareTableProps['choices'][number]) => (
    <>
      <Button
        quiet={!choice.best || chosen !== undefined}
        disabled={chosen === choice.id}
        busy={isBusy(choice.id)}
        aria-label={`Choose ${choice.name}`}
        onClick={() => run(choice.id, () => onChoose(choice.id))}
      >
        {chosen === choice.id ? 'Chosen' : 'Choose'}
      </Button>
      {failure(choice.id) && <Problem>{failure(choice.id)}</Problem>}
    </>
  );
  const [first, ...rest] = rows;
  const fact = (row: CompareTableProps['rows'][number], id: string) => (
    <span key={row.name} data-best={row.best?.includes(id) ? '' : undefined}>
      {!row.plain && <small>{row.name} </small>}
      {row.values[id] ?? '–'}
    </span>
  );
  return (
    <div className="part-panel part-compare">
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it. */}
      <div ref={box} className="part-scroll" tabIndex={0} role="region" aria-label={label}>
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="part-hidden">{label}</span>
              </th>
              {choices.map((choice) => (
                <th key={choice.id} scope="col">
                  {choice.name} {choice.best && <Tag tone="ok">Best</Tag>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                {choices.map((choice) => (
                  <td key={choice.id} data-best={row.best?.includes(choice.id) ? '' : undefined}>
                    {row.values[choice.id] ?? '–'}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td>{failure('choose') && <Problem>{failure('choose')}</Problem>}</td>
              {choices.map((choice) => (
                <td key={choice.id}>{button(choice)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <ul aria-label={label}>
        {choices.map((choice) => (
          <li key={choice.id}>
            <strong>
              {choice.name} {choice.best && <Tag tone="ok">Best</Tag>}
            </strong>
            {first && fact(first, choice.id)}
            <p>{rest.map((row) => fact(row, choice.id))}</p>
            <div>{button(choice)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
