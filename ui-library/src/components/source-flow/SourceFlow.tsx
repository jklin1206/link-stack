'use client';
import { Fragment, type ReactNode } from 'react';
import '../../base/base.css';
import './SourceFlow.css';

export type SourceFlowProps = {
  /** What the picture shows, such as "What feeds Orders". */
  label: string;
  sources: {
    id: string;
    name: string;
    /** The logo or an icon, up to 24 px. */
    logo?: ReactNode;
    /** `working`: it brings something right now. Light runs along its line until the state changes. */
    state: 'on' | 'working' | 'broken';
    /** What it does now, when it last ran, or why it stopped. */
    note?: string;
  }[];
  /** Where it all goes, such as the app. */
  to: { name: string; logo?: ReactNode };
};

const say = { on: 'On', working: 'Working', broken: 'Stopped' };

export function SourceFlow({ label, sources, to }: SourceFlowProps) {
  const middle = sources.length / 2;
  return (
    <div className="part-box part-source-flow" role="group" aria-label={label}>
      <ul>
        {sources.map(({ id, name, logo, state, note }) => (
          <li key={id} data-state={state}>
            <div>
              {logo && <span aria-hidden="true">{logo}</span>}
              <p>
                <strong>{name}</strong>
                <span>{note ?? say[state]}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="part-lines" aria-hidden="true">
        {sources.map(({ id, state }, at) => {
          const line = <path d={`M0 ${at + 0.5}C50 ${at + 0.5} 50 ${middle} 100 ${middle}`} />;
          const box = { viewBox: `0 0 100 ${sources.length}`, preserveAspectRatio: 'none' };
          return (
            <Fragment key={id}>
              <svg {...box} data-state={state}>
                {line}
              </svg>
              {state === 'working' && (
                <svg {...box} className="part-beam" style={{ animationDelay: `${at * -0.7}s` }}>
                  {line}
                </svg>
              )}
            </Fragment>
          );
        })}
      </div>
      <div className="part-to">
        {to.logo && <span aria-hidden="true">{to.logo}</span>}
        <strong>{to.name}</strong>
      </div>
    </div>
  );
}
