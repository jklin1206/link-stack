import { useState } from 'react';
import { Copy } from './copy';
import {
  examplesOf,
  parts,
  partsIn,
  partsWith,
  slug,
  sourceOf,
  textOf,
  type Part,
} from './library';
import { Safe } from './Preview';

const views = ['Preview', 'Code', 'For agents'] as const;

function Text({ text, label }: { text: string; label: string }) {
  return (
    <div className="code">
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it. */}
      <pre tabIndex={0} aria-label={label}>
        {text}
      </pre>
      <Copy quiet text={text} label="Copy" />
    </div>
  );
}

function Links({ title, of }: { title: string; of: Part[] }) {
  if (!of.length) return null;
  return (
    <>
      <h2>{title}</h2>
      <ul className="links">
        {of.map((part) => (
          <li key={part.id}>
            <a href={`#${part.id}`}>{part.name}</a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Item({ part }: { part: Part }) {
  const [view, setView] = useState<(typeof views)[number]>('Preview');
  const examples = examplesOf(part);
  const instead = part.instead.flatMap((id) => parts.find((other) => other.id === id) ?? []);
  return (
    <article className="item">
      <nav className="crumbs" aria-label="You are here">
        <a href="#all">All</a>
        <a href={`#in/${slug(part.level)}`}>{part.level}</a>
        <a href={`#in/${slug(part.level)}/${slug(part.group)}`}>{part.group}</a>
      </nav>
      <div className="title">
        <div>
          <h1>{part.name}</h1>
          <p className="lead">{part.line}</p>
        </div>
        <Copy text={textOf(part)} label="Copy this part" />
      </div>
      <div className="bar">
        <div className="views" role="group" aria-label="View">
          {views.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === view}
              onClick={() => setView(name)}
            >
              {name}
            </button>
          ))}
        </div>
        {part.level === 'Screens' && <a href={`#${part.id}/full`}>Open full size</a>}
      </div>
      {view === 'Preview' &&
        examples.map(({ key, name, Example }) => (
          <section key={key} className="variant" aria-label={name || part.name}>
            {name && <h2>{name}</h2>}
            <div className="stage" data-level={part.level}>
              <div>
                <Safe>
                  <Example />
                </Safe>
              </div>
            </div>
          </section>
        ))}
      {view === 'Code' && <Text text={sourceOf(part)} label={`Code of ${part.name}`} />}
      {view === 'For agents' && <Text text={textOf(part)} label={`${part.name} for agents`} />}
      <div className="facts">
        <div>
          <h2>Use it when</h2>
          <p>{part.use}</p>
          <h2>Not when</h2>
          <p>{part.avoid}</p>
          <Links title="Use instead" of={instead} />
        </div>
        <div>
          <h2>Rules</h2>
          <ul className="rules">
            {part.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
        <div>
          <Links title="Made of" of={partsIn(part)} />
          <Links title="Used in" of={partsWith(part)} />
        </div>
      </div>
    </article>
  );
}
