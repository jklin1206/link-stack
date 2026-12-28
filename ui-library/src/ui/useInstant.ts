import { useRef, useState } from 'react';
import { Failure } from './useTasks';

/**
 * A choice that shows at once and saves behind. Choosing again while it saves wins, and only the
 * last choice is sent after the one on its way. A failed save shows the old value.
 */
export function useInstant<Value>(value: Value, save: (next: Value) => void | Promise<void>) {
  const [wanted, setWanted] = useState<{ to: Value }>();
  const [failure, setFailure] = useState<string>();
  const next = useRef<Value>(value);
  const isSaving = useRef(false);

  const set = async (to: Value) => {
    setWanted({ to });
    setFailure(undefined);
    next.current = to;
    if (isSaving.current) return;
    isSaving.current = true;
    let saved = value;
    try {
      while (next.current !== saved) {
        const sending = next.current;
        await save(sending);
        saved = sending;
      }
    } catch (error) {
      setFailure(error instanceof Failure ? error.message : 'Not saved. Try again.');
      if (!(error instanceof Failure)) reportError(error);
    } finally {
      isSaving.current = false;
      setWanted(undefined);
    }
  };
  const shown = wanted ? wanted.to : value;
  return { shown, failure, set, toggle: () => void set(!shown as Value) };
}
