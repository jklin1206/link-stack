'use client';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { useTasks } from '../../base/useTasks';
import './CheckoutSteps.css';

export type CheckoutStep = {
  id: string;
  /** The question of the step, such as "Choose a time". */
  title: string;
  content: ReactNode;
  /** The words on the main button. It defaults to "Continue". */
  action?: string;
  /** Why the person cannot go on yet, such as "Choose a time". */
  reason?: string | undefined;
  /** Runs on the main button before the next step. Return false to stay. */
  onNext?: () => boolean | void | Promise<boolean | void>;
};

export type CheckoutStepsProps = {
  steps: CheckoutStep[];
  /** The place of the step on screen, from 0. */
  current: number;
  onStep: (step: number) => void;
  /** What is chosen so far. Leave out what is not chosen. */
  summary?: { label: string; value: string }[];
  total?: { label?: string; value: string } | undefined;
  /** In place of everything after the last step. */
  done?: ReactNode;
};

export function CheckoutSteps({
  steps,
  current,
  onStep,
  summary = [],
  total,
  done,
}: CheckoutStepsProps) {
  const at = Math.min(current, steps.length - 1);
  const step = steps[at]!;
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const [isOpen, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const was = useRef(at);
  const list = useId();

  useLayoutEffect(() => {
    if (was.current === at) return;
    was.current = at;
    body.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [at]);

  if (done) return <div className="part-box part-checkout">{done}</div>;

  const next = () => {
    if (step.reason !== undefined) return;
    let goes = true;
    void run(
      step.id,
      () => {
        const result = step.onNext?.();
        if (result instanceof Promise) {
          return result.then((value) => void (goes = value !== false));
        }
        goes = result !== false;
      },
      () => goes && at < steps.length - 1 && onStep(at + 1),
    );
  };
  const rows = (
    <dl>
      {summary.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
  const sum = total && (
    <p className="part-total">
      <span>{total.label ?? 'Total'}</span>
      <strong>{total.value}</strong>
    </p>
  );

  return (
    <div className="part-box part-checkout">
      <div className="part-layout">
        <div ref={body} className="part-main part-scroll">
          <header>
            {at > 0 && <IconButton icon="left" label="Back" onClick={() => onStep(at - 1)} />}
            <span>
              Step {at + 1} of {steps.length}
            </span>
          </header>
          <div className="part-progress" aria-hidden="true">
            <span style={{ width: `${((at + 1) / steps.length) * 100}%` }} />
          </div>
          <h2 ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          {step.content}
        </div>
        <aside aria-label="Summary">
          {summary.length > 0 && (
            <div className="part-summary" id={list} data-open={isOpen ? '' : undefined}>
              <h3>Summary</h3>
              {rows}
              {sum}
            </div>
          )}
          {!summary.length && <p className="part-none">What you choose shows here.</p>}
          <div className="part-go">
            {summary.length > 0 && (
              <button
                type="button"
                className="part-peek"
                aria-expanded={isOpen}
                aria-controls={list}
                onClick={() => setOpen(!isOpen)}
              >
                <strong>{total?.value ?? summary.at(-1)!.value}</strong>
                <span>{isOpen ? 'Hide' : 'Summary'}</span>
              </button>
            )}
            <Button
              busy={isBusy(step.id)}
              once
              {...(step.reason !== undefined && { reason: step.reason })}
              onClick={next}
            >
              {step.action ?? 'Continue'}
            </Button>
          </div>
          {failure(step.id) && <Problem>{failure(step.id)}</Problem>}
        </aside>
      </div>
    </div>
  );
}
