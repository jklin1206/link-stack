'use client';
import { useRef, type ReactNode } from 'react';
import { Icon, Status } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './AgentField.css';

export type AgentFieldProps = {
  /** One field, such as a `TextField` or a `Select`. */
  children: ReactNode;
  /** Whether the agent filled it in. Set it to false as soon as the person types. */
  filled: boolean;
  /** Where the value comes from, such as "From the last invoice". */
  why: string;
  /** The agent is not certain, so the person should look. */
  unsure?: boolean;
  /** Opens the source. */
  onSource?: () => void;
  /** Puts back what was there before. */
  onUndo: () => void | Promise<void>;
};

export function AgentField({ children, filled, why, unsure, onSource, onUndo }: AgentFieldProps) {
  const root = useRef<HTMLDivElement>(null);
  const undo = async () => {
    await onUndo();
    root.current?.querySelector<HTMLElement>('.part-field :is(input, textarea, button)')?.focus();
  };
  const { failure, run } = useTasks({ forgets: true });
  return (
    <div ref={root} className="part-box part-agent-field" data-filled={filled ? '' : undefined}>
      {children}
      {filled && (
        <div className="part-from" data-unsure={unsure ? '' : undefined}>
          <Icon name={unsure ? 'warning' : 'agent'} />
          <Status problem={failure('undo')}>
            {unsure && <strong>Check this. </strong>}
            {onSource ? (
              <button type="button" onClick={onSource}>
                {why}
              </button>
            ) : (
              why
            )}
          </Status>
          <button type="button" onClick={() => run('undo', undo)}>
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
