'use client';
import { Icon } from '../../base/Controls';
import './StageTracker.css';

export type StageTrackerProps = {
  label: string;
  /** The stages in order. `time` is when it happened, or when it should. */
  stages: { name: string; time?: string }[];
  /** The stage it is in now. The first is 0. Past the last means all done. */
  current: number;
  /** Set when the current stage is stuck. */
  problem?: string;
};

export function StageTracker({ label, stages, current, problem }: StageTrackerProps) {
  return (
    <div className="part-box part-stages">
      <ol aria-label={label}>
        {stages.map((stage, at) => {
          const state = at < current ? 'done' : at > current ? 'next' : problem ? 'bad' : 'now';
          return (
            <li
              key={stage.name}
              data-state={state}
              aria-current={at === current ? 'step' : undefined}
            >
              <i>{state === 'done' && <Icon name="check" />}</i>
              <strong>{stage.name}</strong>
              <span>{stage.time}</span>
            </li>
          );
        })}
      </ol>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
