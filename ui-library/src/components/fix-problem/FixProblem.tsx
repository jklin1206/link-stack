'use client';
import { useState } from 'react';
import { Changes, type Change } from '../changes/Changes';
import { NextStep } from '../next-step/NextStep';
import { Question, type QuestionProps } from '../question/Question';
import { Run, type RunStep } from '../run/Run';
import './FixProblem.css';

export type FixProblemProps = {
  /** What went wrong, such as "3 lines have no price". */
  title: string;
  line: string;
  /** What the agent must know. */
  question: Pick<QuestionProps, 'question' | 'options'>;
  /** What it will change with that answer. */
  changesFor: (answer: string) => Change[];
  /** Saves the changes that the person kept. */
  onApply: (answer: string, ids: string[]) => void | Promise<void>;
  onUndo: () => void | Promise<void>;
  /** The run that goes on after the fix. */
  run: { title: string; steps: RunStep[]; doneCount: number; finished: boolean };
  /** Goes on with the run. */
  onContinue: () => void;
};

export function FixProblem({
  title,
  line,
  question,
  changesFor,
  onApply,
  onUndo,
  run,
  onContinue,
}: FixProblemProps) {
  const [isStarted, setStarted] = useState(false);
  const [answer, setAnswer] = useState<string>();
  const [applied, setApplied] = useState<string[]>();
  const [isGoing, setGoing] = useState(false);
  return (
    <div className="part-box part-fix">
      {!applied && (
        <NextStep
          tone="bad"
          title={title}
          line={line}
          {...(!isStarted && { action: { label: 'Fix it', onPress: () => setStarted(true) } })}
        />
      )}
      {isStarted && !applied && (
        <Question
          {...question}
          answer={answer}
          onAnswer={setAnswer}
          onChange={() => setAnswer(undefined)}
        />
      )}
      {answer !== undefined && (
        <Changes
          key={answer}
          title="What the agent will change"
          changes={changesFor(answer)}
          applied={applied}
          onApply={async (ids) => {
            await onApply(answer, ids);
            setApplied(ids);
          }}
          {...(!isGoing && {
            onUndo: async () => {
              await onUndo();
              setApplied(undefined);
            },
          })}
        />
      )}
      {applied &&
        (isGoing ? (
          <Run {...run} state={run.finished ? 'finished' : 'working'} />
        ) : (
          <NextStep
            tone="ok"
            title="That is fixed."
            line="The work can go on from where it stopped."
            action={{
              label: 'Continue',
              onPress: () => {
                setGoing(true);
                onContinue();
              },
            }}
          />
        ))}
    </div>
  );
}
