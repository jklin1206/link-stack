'use client';
import { Icon } from '../../base/Controls';
import './Stepper.css';

export type StepperProps = {
  /** One or two words each. */
  steps: string[];
  /** The step on screen. The first is 0. */
  current: number;
  /** Lets people go back to a step that is done. */
  onOpen?: (step: number) => void;
};

export function Stepper({ steps, current, onOpen }: StepperProps) {
  return (
    <ol className="part-box part-stepper" aria-label={`Step ${current + 1} of ${steps.length}`}>
      {steps.map((step, at) => {
        const state = at < current ? 'done' : at === current ? 'now' : 'next';
        const content = (
          <>
            <span className="part-mark">{state === 'done' ? <Icon name="check" /> : at + 1}</span>
            <span className="part-name">{step}</span>
          </>
        );
        return (
          <li key={step} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            {state === 'done' && onOpen ? (
              <button type="button" onClick={() => onOpen(at)}>
                {content}
              </button>
            ) : (
              <span>{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
