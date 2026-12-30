'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Status } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './Question.css';

export type QuestionOption = {
  id: string;
  label: string;
  /** What happens with this answer, in a few words. Shown before the person continues. */
  leadsTo: string;
  /** The same once the answer is given, such as "Ordering from Hallam". Without it, `leadsTo` stays. */
  outcome?: string;
};

export type QuestionProps = {
  question: string;
  /** Two to four answers work best. Each gets a letter key. */
  options: QuestionOption[];
  /** The id of the answer that was given. Leave it out while the question is open. */
  answer?: string | undefined;
  /** Save the answer, then set `answer`. */
  onAnswer: (id: string) => void | Promise<void>;
  /** Opens the question again: clear `answer`. Leave it out when the answer is final. */
  onChange?: () => void | Promise<void>;
};

export function Question({ question, options, answer, onAnswer, onChange }: QuestionProps) {
  const name = useId();
  const part = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(answer);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const given = options.find((option) => option.id === answer);
  const picked = options.find((option) => option.id === chosen);

  const lastAnswer = useRef(answer);
  useEffect(() => {
    if (lastAnswer.current === answer) return;
    lastAnswer.current = answer;
    if (document.activeElement !== document.body) return;
    const next = given ? (onChange ? 'button' : '.part-ask') : 'input:checked';
    part.current?.querySelector<HTMLElement>(next)?.focus();
  }, [answer, given, onChange]);

  const send = () => {
    if (picked) void run('answer', () => onAnswer(picked.id));
  };

  const choose = (option: QuestionOption) => {
    if (!isBusy('answer')) setChosen(option.id);
  };
  const pressKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (given || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      send();
    }
    const at = event.key.length === 1 ? event.key.toLowerCase().charCodeAt(0) - 97 : -1;
    const option = options[at];
    if (!option) return;
    choose(option);
    event.currentTarget.querySelectorAll('input')[at]?.focus();
  };

  return (
    <div ref={part} className="part-panel part-question" onKeyDown={pressKey}>
      {given ? (
        <>
          <p className="part-ask" tabIndex={-1}>
            {given.label}
          </p>
          <div className="part-end">
            <Status problem={failure('change')}>{given.outcome ?? given.leadsTo}</Status>
            {onChange && (
              <Button
                key="change"
                once
                quiet
                busy={isBusy('change')}
                onClick={() => {
                  setChosen(given.id);
                  void run('change', onChange);
                }}
              >
                Change
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <fieldset aria-disabled={isBusy('answer')}>
            <legend className="part-ask">{question}</legend>
            {options.map((option, index) => (
              <label key={option.id} className="part-option">
                <input
                  type="radio"
                  name={name}
                  checked={chosen === option.id}
                  onChange={() => choose(option)}
                />
                <kbd aria-hidden="true">{String.fromCharCode(65 + index)}</kbd>
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>
          <div className="part-end">
            <Status problem={failure('answer')}>{picked?.leadsTo}</Status>
            <Button key="send" once disabled={!picked} busy={isBusy('answer')} onClick={send}>
              Continue
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
