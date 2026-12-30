'use client';
import { Button, Problem, type Tone } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './NextStep.css';

export type NextStepProps = {
  tone?: Exclude<Tone, 'plain'>;
  /** Whose move it is and what it is, such as "Choose a carrier". */
  title: string;
  line?: string;
  /** Leave it out when it is not the person's move. */
  action?: { label: string; onPress: () => void | Promise<void> };
};

export function NextStep({ tone = 'you', title, line, action }: NextStepProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <div className="part-panel part-next" data-tone={tone}>
      <div>
        <strong>{title}</strong>
        {line && <p>{line}</p>}
        {failure('action') && <Problem>{failure('action')}</Problem>}
      </div>
      {action && (
        <Button once busy={isBusy('action')} onClick={() => run('action', action.onPress)}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
