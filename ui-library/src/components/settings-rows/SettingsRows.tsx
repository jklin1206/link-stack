'use client';
import { useState, type ReactNode } from 'react';
import { Problem } from '../../base/Controls';
import '../../base/base.css';
import { useTasks } from '../../base/useTasks';
import './SettingsRows.css';

export type SettingsRowsProps = {
  title: string;
  /** What these settings are for. */
  line?: string;
  rows: {
    id: string;
    name: string;
    line?: string;
    /**
     * One control, such as a `Button` or a `Select` with a hidden label. For a setting that saves at
     * once, a function: pass the save to `save`, and the row says Saving, Saved or why it failed.
     */
    control: ReactNode | ((save: (task: () => void | Promise<void>) => Promise<void>) => ReactNode);
  }[];
};

export function SettingsRows({ title, line, rows }: SettingsRowsProps) {
  const { isBusy, failure, run } = useTasks();
  const [saved, setSaved] = useState<string>();
  const save = (id: string) => (task: () => void | Promise<void>) => {
    setSaved(undefined);
    return run(id, task, () => setSaved(id));
  };
  return (
    <section className="part-box part-settings" aria-label={title}>
      <h2>{title}</h2>
      {line && <p>{line}</p>}
      <div className="part-panel">
        {rows.map((row) => (
          <div key={row.id} className="part-row">
            <div>
              <strong>{row.name}</strong>
              {row.line && <span>{row.line}</span>}
              {failure(row.id) && <Problem>{failure(row.id)}</Problem>}
            </div>
            <div>
              {typeof row.control === 'function' ? (
                <>
                  <span className="part-saved" role="status">
                    {isBusy(row.id) ? 'Saving' : saved === row.id && 'Saved'}
                  </span>
                  {row.control(save(row.id))}
                </>
              ) : (
                row.control
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
