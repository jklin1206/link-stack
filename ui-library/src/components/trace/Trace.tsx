'use client';
import { useState } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import '../../base/keyboard';
import './Trace.css';

export type TraceStep = {
  id: string;
  /** What the agent did, in the past tense, such as "Read 3 quotes". */
  text: string;
  icon?: IconName;
  /** What it saw or used. The line opens to show it. */
  detail?: string;
  failed?: boolean;
};

export type TraceProps = {
  /** The line while it is folded, such as "Checked stock at 3 sites". */
  summary: string;
  steps: TraceStep[];
  openAtStart?: boolean;
};

export function Trace({ summary, steps, openAtStart = false }: TraceProps) {
  const [isOpen, setOpen] = useState(openAtStart);
  const [shown, setShown] = useState<string>();
  return (
    <div className="part-box part-trace">
      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        {summary}
        <Icon name="right" />
      </button>
      {isOpen && (
        <ol>
          {steps.map((step) => (
            <li key={step.id} data-failed={step.failed ? '' : undefined}>
              <Icon name={step.failed ? 'cross' : (step.icon ?? 'check')} />
              {step.detail ? (
                <button
                  type="button"
                  aria-expanded={shown === step.id}
                  onClick={() => setShown(shown === step.id ? undefined : step.id)}
                >
                  {step.text}
                </button>
              ) : (
                <span>{step.text}</span>
              )}
              {shown === step.id && <p>{step.detail}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
