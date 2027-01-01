import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import library from '../../library.json';
import { Button, Icon } from '../base/Controls';
import { PartsProvider, type Theme } from '../base/PartsProvider';
import { Copy } from './copy';
import { Home } from './Home';
import { Item } from './Item';
import { agentStart, examplesOf, levels, parts, slug } from './library';
import './site.css';

const watchHash = (changed: () => void) => {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
};
const useHash = () => useSyncExternalStore(watchHash, () => window.location.hash.slice(1));

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark' ? 'dark' : 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function saveTheme(theme: Theme) {
  try {
    localStorage.setItem('theme', theme);
  } catch (error) {
    console.warn('The theme is not saved for the next visit.', error);
  }
}

/** A new page starts at the top. Going back returns to the same card. */
function useScrollPlace(hash: string) {
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
    window.scrollTo(0, window.history.state?.scroll ?? 0);
    let timer = 0;
    const saveNow = () => window.history.replaceState({ scroll: window.scrollY }, '');
    const save = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(saveNow, 100);
    };
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('click', saveNow, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', save);
      window.removeEventListener('click', saveNow, { capture: true });
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Each address has its own place.
  }, [hash]);
}

function Menu({ place }: { place: string[] }) {
  const here = (path: string) => (place.join('/') === path ? 'page' : undefined);
  return (
    <nav className="menu" aria-label="Library">
      <a href="#all" aria-current={here('')}>
        All <span>{parts.length}</span>
      </a>
      {levels.map(({ level, groups, parts: own }) => (
        <div key={level}>
          <a href={`#in/${slug(level)}`} aria-current={here(slug(level))}>
            <strong>{level}</strong> <span>{own.length}</span>
          </a>
          {groups.map(({ name, parts: inGroup }) => (
            <a
              key={name}
              className="group"
              href={`#in/${slug(level)}/${slug(name)}`}
              aria-current={here(`${slug(level)}/${slug(name)}`)}
            >
              {name} <span>{inGroup.length}</span>
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function Site() {
  const hash = useHash();
  const [first = '', ...rest] = hash.split('/');
  const part = parts.find(({ id }) => id === first);
  const place = first === 'in' ? rest : part ? [slug(part.level), slug(part.group)] : [];
  const isGroup = levels.some(
    ({ level, groups }) =>
      slug(level) === rest[0] && (!rest[1] || groups.some(({ name }) => slug(name) === rest[1])),
  );
  const isUnknown = first === 'in' ? !isGroup : !part && !['', 'all'].includes(first);
  const [theme, setTheme] = useState(readTheme);
  const [typed, setTyped] = useState('');
  const text = hash === '' ? typed : '';
  const field = useRef<HTMLInputElement>(null);
  const other = theme === 'dark' ? 'light' : 'dark';
  useScrollPlace(hash);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select'))
        return;
      event.preventDefault();
      field.current?.focus();
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  const isFull = part !== undefined && rest[0] === 'full';
  useEffect(() => {
    if (!isFull) return;
    const leave = (event: KeyboardEvent) => {
      const isOpen = document.querySelector(
        '.part-popup, .part-dialog, .part-drawer, .part-tour, .part-bulk, [data-lifting]',
      );
      const isTyping = event.target instanceof Element && event.target.closest('input, textarea');
      if (event.key === 'Escape' && !isOpen && !isTyping) window.location.hash = first;
    };
    window.addEventListener('keydown', leave, { capture: true });
    return () => window.removeEventListener('keydown', leave, { capture: true });
  }, [isFull, first]);

  if (isFull) {
    const examples = examplesOf(part);
    const { Example } = examples[Number(rest[1]) || 0] ?? examples[0]!;
    return (
      <PartsProvider theme={theme}>
        <div className="full">
          <a href={`#${part.id}`}>
            <Icon name="left" />
            Back to the library
          </a>
          <div>
            <Example />
          </div>
        </div>
      </PartsProvider>
    );
  }
  return (
    <PartsProvider theme={theme}>
      <div className="site">
        <header>
          <a href="#all">{library.name}</a>
          <label className="search">
            <Icon name="search" />
            <input
              ref={field}
              type="search"
              aria-label="Search the library"
              placeholder="Find a part, or say what people must do"
              value={text}
              onChange={(event) => {
                setTyped(event.target.value);
                window.location.hash = '';
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setTyped('');
              }}
            />
            <kbd>/</kbd>
          </label>
          <Button
            quiet
            onClick={() => {
              setTheme(other);
              saveTheme(other);
            }}
          >
            {other === 'dark' ? 'Dark' : 'Light'}
          </Button>
          <Copy text={agentStart} label="Copy agent setup" />
        </header>
        <div className="body">
          <Menu place={text ? ['search'] : place} />
          <main key={part?.id}>
            {part ? (
              <Item part={part} />
            ) : isUnknown ? (
              <>
                <h1>No part is called “{first === 'in' ? rest.join('/') : first}”</h1>
                <p className="lead">
                  The address may be old. <a href="#all">See every part</a>, or search above.
                </p>
              </>
            ) : (
              <Home place={place} typed={text} />
            )}
          </main>
        </div>
      </div>
    </PartsProvider>
  );
}
