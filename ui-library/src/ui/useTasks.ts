import { useCallback, useRef, useState } from 'react';

type State = 'busy' | { failed: string };

/** Throw it from a callback to tell the person why it failed: `throw new Failure('The bank is closed.')`. */
export class Failure extends Error {}

/** With `forgets`, a new task clears the failure of the one before. */
export function useTasks({ forgets = false } = {}) {
  const [states, setStates] = useState<Readonly<Record<string, State>>>({});
  const running = useRef(new Set<string>());

  const run = useCallback(
    async (key: string, action: () => void | Promise<void>, done?: () => void) => {
      if (running.current.has(key)) return;
      const mark = (state?: State) =>
        setStates((old) => {
          const next: Record<string, State> = forgets ? {} : { ...old };
          if (state) next[key] = state;
          else delete next[key];
          return next;
        });
      running.current.add(key);
      try {
        mark();
        const result = action();
        if (result instanceof Promise) {
          mark('busy');
          await result;
        }
        mark();
        done?.();
      } catch (error) {
        if (error instanceof Failure) return mark({ failed: error.message });
        mark({ failed: 'That did not work. Try again.' });
        reportError(error);
      } finally {
        running.current.delete(key);
      }
    },
    [forgets],
  );
  /** Takes the failures away, such as when what caused one is changed. */
  const clear = useCallback(
    () =>
      setStates((old) => {
        const busy = Object.entries(old).filter(([, state]) => state === 'busy');
        return busy.length === Object.keys(old).length ? old : Object.fromEntries(busy);
      }),
    [],
  );
  const isBusy = (key: string) => states[key] === 'busy';
  const failure = (key: string) => {
    const state = states[key];
    return typeof state === 'object' ? state.failed : undefined;
  };
  return { isBusy, failure, run, clear };
}
