'use client';
import { useState } from 'react';
import { Button, Status } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { InlineEdit } from '../inline-edit/InlineEdit';
import { useTasks } from '../../base/useTasks';
import './Plan.css';

export type PlanStep = { id: string; text: string };

export type PlanProps = {
  title: string;
  steps: PlanStep[];
  /** Gets the steps that are left, with the person's words. Then show a `Run`. */
  onStart: (steps: PlanStep[]) => void | Promise<void>;
  /** What it will not do, or when it asks. */
  promise?: string;
};

export function Plan({ title, steps, onStart, promise }: PlanProps) {
  const [draft, setDraft] = useState(steps);
  const [removed, setRemoved] = useState<{ step: PlanStep; at: number }>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isWaiting = isBusy('start');

  return (
    <div className="part-panel part-plan">
      <div className="part-top">
        <strong>{title}</strong>
        {removed && !isWaiting && (
          <Button
            quiet
            onClick={() => {
              setDraft([...draft.slice(0, removed.at), removed.step, ...draft.slice(removed.at)]);
              setRemoved(undefined);
            }}
          >
            Undo
          </Button>
        )}
      </div>
      <ol>
        {draft.map((step, at) => (
          <li key={step.id}>
            <span className="part-mark">{at + 1}</span>
            <InlineEdit
              label={`Step ${at + 1}`}
              value={step.text}
              onSave={(text) =>
                setDraft(draft.map((other) => (other === step ? { ...step, text } : other)))
              }
            />
            <IconButton
              icon="cross"
              label="Leave out"
              disabled={isWaiting}
              onClick={() => {
                setDraft(draft.filter((other) => other !== step));
                setRemoved({ step, at });
              }}
            />
          </li>
        ))}
      </ol>
      <div className="part-end">
        <Status problem={failure('start')}>{promise}</Status>
        <Button
          once
          disabled={!draft.length}
          busy={isWaiting}
          onClick={() => run('start', () => onStart(draft))}
        >
          Start
        </Button>
      </div>
    </div>
  );
}
