'use client';
import { useState, type ReactNode } from 'react';
import { Button, Status } from '../../base/Controls';
import { Stepper } from '../stepper/Stepper';
import { useTasks } from '../../base/useTasks';
import './OnboardingScreen.css';

export type OnboardingScreenProps = {
  brand: ReactNode;
  /** Three to five steps. Ask only what the app needs to start. */
  steps: {
    name: string;
    /** The question, such as "Where do your orders come from?". */
    title: string;
    line?: string;
    content: ReactNode;
    /** False while the answer is missing. */
    ready: boolean;
    optional?: boolean;
  }[];
  finishLabel?: string;
  onFinish: () => void | Promise<void>;
};

export function OnboardingScreen({
  brand,
  steps,
  finishLabel = 'Start',
  onFinish,
}: OnboardingScreenProps) {
  const [at, setAt] = useState(0);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const step = steps[at];
  const isLast = at === steps.length - 1;
  if (!step) return null;
  const goOn = () => (isLast ? void run('finish', onFinish) : setAt(at + 1));
  return (
    <main className="part-box part-onboarding">
      <div className="part-head">
        <div className="part-brand">{brand}</div>
        <div className="part-steps">
          <Stepper steps={steps.map(({ name }) => name)} current={at} onOpen={setAt} />
        </div>
      </div>
      <form
        key={step.name}
        onSubmit={(event) => {
          event.preventDefault();
          if (step.ready) goOn();
        }}
      >
        <h1>{step.title}</h1>
        {step.line && <p>{step.line}</p>}
        <div className="part-body">{step.content}</div>
        <div className="part-foot">
          {at > 0 && (
            <Button quiet disabled={isBusy('finish')} onClick={() => setAt(at - 1)}>
              Back
            </Button>
          )}
          <Status problem={failure('finish')}>{null}</Status>
          {step.optional && !step.ready && (
            <Button quiet onClick={goOn}>
              Skip
            </Button>
          )}
          <Button type="submit" disabled={!step.ready} busy={isBusy('finish')}>
            {isLast ? finishLabel : 'Continue'}
          </Button>
        </div>
      </form>
    </main>
  );
}
