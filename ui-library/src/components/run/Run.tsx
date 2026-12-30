'use client';
import { Button, Icon, Problem, Status, Tag, type Tone } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './Run.css';

export type RunStep = {
  id: string;
  /** While it runs, such as "Comparing the quotes". */
  doing: string;
  /** Once it is done, in the past tense, such as "Compared the quotes". */
  done: string;
  /** What the step found, in a few words. Shown once it is done. */
  result?: string;
};

export type RunState = 'working' | 'stopped' | 'finished' | 'failed';

export type RunProps = {
  title: string;
  steps: RunStep[];
  /** How many steps are done. The next one is the current step. */
  doneCount: number;
  state: RunState;
  /** Why the current step failed and what to do, in one sentence. */
  problem?: string;
  onStop?: () => void | Promise<void>;
  /** Goes on after a stop, and tries again after a failure. */
  onContinue?: () => void | Promise<void>;
  onRunAgain?: () => void | Promise<void>;
};

const labels: Record<RunState, { tag: string; tone: Tone; button: string }> = {
  working: { tag: 'Working', tone: 'busy', button: 'Stop' },
  stopped: { tag: 'Stopped', tone: 'plain', button: 'Continue' },
  failed: { tag: 'Failed', tone: 'bad', button: 'Try again' },
  finished: { tag: 'Finished', tone: 'ok', button: 'Run again' },
};

export function Run({
  title,
  steps,
  doneCount,
  state,
  problem,
  onStop,
  onContinue,
  onRunAgain,
}: RunProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const { tag, tone, button } = labels[state];
  const press = { working: onStop, stopped: onContinue, failed: onContinue, finished: onRunAgain }[
    state
  ];
  const total = `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`;
  const progress =
    state === 'finished'
      ? `${total} done`
      : `Step ${Math.min(doneCount + 1, steps.length)} of ${steps.length}`;

  const isStepShown = state !== 'failed' || doneCount < steps.length;

  return (
    <div className="part-panel part-run">
      <div className="part-top">
        <strong>{title}</strong>
        <Tag tone={tone}>{tag}</Tag>
      </div>
      <ol>
        {steps.map((step, index) => {
          const isDone = index < doneCount;
          const now = index === doneCount && state !== 'finished' ? state : undefined;
          return (
            <li
              key={step.id}
              data-step={isDone ? 'done' : (now ?? 'next')}
              aria-current={now ? 'step' : undefined}
            >
              <span className="part-mark">
                {isDone && <Icon name="check" />}
                {now === 'failed' && <Icon name="cross" />}
              </span>
              <span>{isDone ? step.done : step.doing}</span>
              <span className="part-result">{isDone && step.result}</span>
              {now === 'failed' && problem && <Problem>{problem}</Problem>}
            </li>
          );
        })}
      </ol>
      <div className="part-end">
        <Status problem={failure(button) ?? (isStepShown ? undefined : problem)}>
          {steps.length > 0 ? progress : 'Starting'}
        </Status>
        {press && (
          <Button quiet once busy={isBusy(button)} onClick={() => run(button, press)}>
            {button}
          </Button>
        )}
      </div>
    </div>
  );
}
