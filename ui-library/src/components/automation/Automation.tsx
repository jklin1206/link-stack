'use client';
import { useEffect, useRef } from 'react';
import { Checkbox } from '../checkbox/Checkbox';
import {
  ConditionBuilder,
  type ConditionField,
  type Conditions,
} from '../condition-builder/ConditionBuilder';
import { Button, Status } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { Select, type SelectOption } from '../select/Select';
import { useTasks } from '../../base/useTasks';
import './Automation.css';

export type AutomationValue = {
  /** The id of what starts it. */
  when: string;
  conditions: Conditions;
  /** In order. With `asks`, the agent waits for a person before this step. */
  steps: { id: string; action: string; asks: boolean }[];
};

export type AutomationProps = {
  /** What can start it, such as "An order is late". */
  starts: SelectOption[];
  fields: ConditionField[];
  /** What the agent can do. `always` ones pay or reach other people, so they always ask. */
  actions: (SelectOption & { always?: boolean })[];
  value: AutomationValue;
  onChange: (value: AutomationValue) => void;
  /** How many it would have touched, such as "It fits 12 orders of the last 30 days." */
  fits?: string;
  onSave: () => void | Promise<void>;
  saveLabel?: string;
};

export function Automation({
  starts,
  fields,
  actions,
  value,
  onChange,
  fits,
  onSave,
  saveLabel = 'Turn on',
}: AutomationProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const { when, conditions, steps } = value;
  const root = useRef<HTMLElement>(null);
  const isNew = useRef(false);
  useEffect(() => {
    if (isNew.current)
      root.current?.querySelector<HTMLElement>('ol > li:last-child .part-select')?.focus();
    isNew.current = false;
  });
  const alwaysAsks = (id: string) => Boolean(actions.find((each) => each.value === id)?.always);
  const setStep = (id: string, change: Partial<AutomationValue['steps'][number]>) =>
    onChange({
      ...value,
      steps: steps.map((step) => (step.id === id ? { ...step, ...change } : step)),
    });
  const isReady =
    when !== '' &&
    steps.length > 0 &&
    steps.every((step) => step.action !== '') &&
    conditions.rows.every((row) => row.value.trim() !== '');
  return (
    <section ref={root} className="part-panel part-automation" aria-label="Automation">
      <div>
        <h3>When</h3>
        <Select
          hideLabel
          label="When"
          options={starts}
          value={when}
          onChange={(to) => onChange({ ...value, when: to })}
        />
      </div>
      <div>
        <h3>Only if</h3>
        <ConditionBuilder
          fields={fields}
          value={conditions}
          onChange={(to) => onChange({ ...value, conditions: to })}
        />
      </div>
      <div>
        <h3>Then the agent</h3>
        <ol>
          {steps.map((step, at) => (
            <li key={step.id}>
              <Select
                hideLabel
                label={`Step ${at + 1}`}
                options={actions}
                value={step.action}
                onChange={(action) =>
                  setStep(step.id, { action, asks: step.asks || alwaysAsks(action) })
                }
              />
              <Checkbox
                label="Ask me first"
                checked={step.asks}
                disabled={alwaysAsks(step.action)}
                onChange={(asks) => setStep(step.id, { asks })}
              />
              <IconButton
                icon="cross"
                label={`Remove step ${at + 1}`}
                onClick={() => {
                  onChange({ ...value, steps: steps.filter(({ id }) => id !== step.id) });
                  root.current?.querySelector<HTMLElement>('.part-more')?.focus();
                }}
              />
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="part-more"
          onClick={() => {
            const id = String(Math.max(0, ...steps.map((step) => Number(step.id) || 0)) + 1);
            isNew.current = true;
            onChange({ ...value, steps: [...steps, { id, action: '', asks: true }] });
          }}
        >
          Add step
        </button>
      </div>
      <div className="part-end">
        <Status problem={failure('save')}>{isReady ? fits : 'Some fields are still empty.'}</Status>
        <Button busy={isBusy('save')} disabled={!isReady} onClick={() => run('save', onSave)}>
          {saveLabel}
        </Button>
      </div>
    </section>
  );
}
