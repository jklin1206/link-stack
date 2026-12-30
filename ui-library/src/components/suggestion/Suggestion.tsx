'use client';
import { useEffect, useRef } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './Suggestion.css';

export type SuggestionProps = {
  /** What the agent offers to do, as a full sentence. */
  text: string;
  /** The proof, in one line, such as "You did this for the last 4 orders". */
  why?: string;
  acceptLabel?: string;
  onAccept: () => void | Promise<void>;
  onDismiss: () => void;
  /** Set once it is done. */
  accepted?: boolean;
  onUndo?: () => void | Promise<void>;
};

export function Suggestion({
  text,
  why,
  acceptLabel = 'Do it',
  onAccept,
  onDismiss,
  accepted = false,
  onUndo,
}: SuggestionProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(accepted);
  useEffect(() => {
    if (was.current === accepted) return;
    was.current = accepted;
    if (document.activeElement === document.body) root.current?.querySelector('button')?.focus();
  }, [accepted]);
  const task = accepted ? 'undo' : 'accept';
  return (
    <div ref={root} className="part-panel part-suggestion">
      <Icon name={accepted ? 'check' : 'agent'} />
      <div>
        <strong>{text}</strong>
        <Status problem={failure(task)}>{accepted ? 'Done.' : why}</Status>
      </div>
      <span>
        {accepted
          ? onUndo && (
              <Button
                key="undo"
                quiet
                once
                busy={isBusy('undo')}
                onClick={() => run('undo', onUndo)}
              >
                Undo
              </Button>
            )
          : [
              <Button key="no" quiet disabled={isBusy('accept')} onClick={onDismiss}>
                No
              </Button>,
              <Button
                key="yes"
                once
                busy={isBusy('accept')}
                onClick={() => run('accept', onAccept)}
              >
                {acceptLabel}
              </Button>,
            ]}
      </span>
    </div>
  );
}
