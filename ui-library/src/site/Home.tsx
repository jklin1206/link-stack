import { useDeferredValue } from 'react';
import { find } from '../../lib/library.mjs';
import { levels, parts, slug, type Part } from './library';
import { Preview } from './Preview';

function Card({ part }: { part: Part }) {
  return (
    <li>
      <a className="card" href={`#${part.id}`} aria-label={part.name} title={part.line}>
        <Preview part={part} />
        <strong>{part.name}</strong>
        <span>{part.line}</span>
      </a>
    </li>
  );
}

function Grid({ of }: { of: Part[] }) {
  const isWide = of.every((part) => part.level === 'Screens' || part.level === 'Flows');
  return (
    <ul className="grid" data-wide={isWide ? '' : undefined}>
      {of.map((part) => (
        <Card key={part.id} part={part} />
      ))}
    </ul>
  );
}

/** Names first, so that half a word already finds a part. Then what a person describes. */
export function search(text: string) {
  const typed = text.trim().toLowerCase();
  const named = parts.filter((part) =>
    [part.name, part.group].some((name) =>
      name
        .toLowerCase()
        .split(' ')
        .some((_, at, all) => all.slice(at).join(' ').startsWith(typed)),
    ),
  );
  return [...new Set([...named, ...find(parts, typed)])];
}

export function Home({ place, typed }: { place: string[]; typed: string }) {
  const text = useDeferredValue(typed);
  if (text.trim()) {
    const found = search(text);
    const near = found.length ? [] : find(parts, text, 0);
    return (
      <section>
        <h1>{found.length ? `Results for “${text.trim()}”` : `Nothing for “${text.trim()}”`}</h1>
        {found.length ? (
          <Grid of={found} />
        ) : (
          <>
            <p className="lead">
              {near.length
                ? 'These come closest.'
                : 'Describe what the person must do, such as “approve invoices”.'}
            </p>
            <Grid of={near} />
          </>
        )}
      </section>
    );
  }
  const [levelSlug, groupSlug] = place;
  const shown = levels.filter(({ level }) => !levelSlug || slug(level) === levelSlug);
  return (
    <>
      <h1>{levelSlug ? shown[0]?.level : 'Everything a work app needs'}</h1>
      <p className="lead">
        {levelSlug
          ? about[levelSlug]
          : `${parts.length} finished parts, from whole screens down to a button. Your agents copy them with one command.`}
      </p>
      {shown.map(({ level, groups }) =>
        groups
          .filter(({ name }) => !groupSlug || slug(name) === groupSlug)
          .map((group) => (
            <section key={level + group.name}>
              <h2>
                {group.name}
                {!levelSlug && <span>{level}</span>}
              </h2>
              <Grid of={group.parts} />
            </section>
          )),
      )}
    </>
  );
}

const about: Record<string, string> = {
  screens: 'Whole pages. Start here: one of these is often most of the app.',
  flows: 'More than one step, from start to finish, with the way back.',
  blocks: 'One job inside a page.',
  controls: 'The smallest parts. Screens, flows and blocks are made of these.',
};
