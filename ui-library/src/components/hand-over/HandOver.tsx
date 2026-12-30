'use client';
import { useState } from 'react';
import { Message } from '../message/Message';
import { Plan, type PlanStep } from '../plan/Plan';
import { Run, type RunProps } from '../run/Run';
import { Thinking } from '../thinking/Thinking';
import './HandOver.css';

export type HandOverProps = {
  /** Such as "What should the agent do?". */
  title: string;
  placeholder: string;
  /** Makes a plan from the person's words. */
  onAsk: (text: string) => Promise<{ title: string; steps: PlanStep[]; promise?: string }>;
  /** Starts the work. Then keep `run` up to date. */
  onStart: (steps: PlanStep[]) => void | Promise<void>;
  run?: RunProps | undefined;
};

export function HandOver({ title, placeholder, onAsk, onStart, run }: HandOverProps) {
  const [asked, setAsked] = useState<string>();
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof onAsk>>>();
  return (
    <div className="part-box part-hand-over">
      {!asked && <h2>{title}</h2>}
      {asked && <p className="part-asked">{asked}</p>}
      {run ? (
        <Run {...run} />
      ) : plan ? (
        <>
          <Plan key={asked} {...plan} onStart={onStart} />
          <button
            type="button"
            className="part-again"
            onClick={() => {
              setPlan(undefined);
              setAsked(undefined);
            }}
          >
            Ask for something else
          </button>
        </>
      ) : (
        <>
          {asked && <Thinking>Making a plan</Thinking>}
          <Message
            placeholder={placeholder}
            onSend={async (text) => {
              setAsked(text);
              try {
                setPlan(await onAsk(text));
              } catch (error) {
                setAsked(undefined);
                throw error;
              }
            }}
          />
        </>
      )}
    </div>
  );
}
