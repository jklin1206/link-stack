'use client';
import { useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { useTasks } from '../../base/useTasks';
import './GettingStarted.css';

export type GettingStartedProps = {
  title: string;
  /** Three to six. The app knows when one is done, so nobody ticks it by hand. */
  steps: {
    id: string;
    title: string;
    /** What the person gets from it. */
    line: string;
    done: boolean;
    action: { label: string; onPress: () => void | Promise<void> };
  }[];
  /** Puts it away. Keep a way back in the help menu. */
  onHide: () => void;
};

export function GettingStarted({ title, steps, onHide }: GettingStartedProps) {
  const { isBusy, failure, run } = useTasks();
  const [chosen, setChosen] = useState<string>();
  const left = steps.filter((step) => !step.done);
  const open = left.find((step) => step.id === chosen) ?? left[0];
  const count = steps.length - left.length;
  return (
    <section className="part-panel part-start" aria-label={title}>
      <div className="part-top">
        <h2>{left.length ? title : 'All set'}</h2>
        <span role="status">
          {count} of {steps.length} done
        </span>
        <IconButton icon="cross" label="Put away" onClick={onHide} />
      </div>
      <ul>
        {steps.map((step) => {
          const isOpen = step === open;
          return (
            <li key={step.id} data-done={step.done ? '' : undefined}>
              <span className="part-mark">{step.done && <Icon name="check" />}</span>
              {step.done || isOpen ? (
                <strong>
                  {step.title}
                  {step.done && <span className="part-hidden">, done</span>}
                </strong>
              ) : (
                <button type="button" aria-expanded={false} onClick={() => setChosen(step.id)}>
                  {step.title}
                </button>
              )}
              {isOpen && (
                <div>
                  <p>{step.line}</p>
                  <Button busy={isBusy(step.id)} onClick={() => run(step.id, step.action.onPress)}>
                    {step.action.label}
                  </Button>
                  {failure(step.id) && <Problem>{failure(step.id)}</Problem>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
