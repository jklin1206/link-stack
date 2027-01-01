import { useRef, type FormEvent, type MouseEvent } from 'react';

type Details = { reason: string; cancel: () => void };

/** For the backdrop of a box that a press outside may leave open. The focus stays in the box. */
export const keepsFocus = { onMouseDown: (event: MouseEvent) => event.preventDefault() };

/** A press outside never throws away typed text, and nothing closes a box while it saves. */
export function useSafeClose(onOpenChange?: (open: boolean) => void, isBusy = false) {
  const typedIn = useRef<Element>(null);
  return {
    onInput: (event: FormEvent) => {
      const isText =
        event.target instanceof Element &&
        event.target.matches('textarea, input:not([type=checkbox], [type=radio], [type=range])');
      if (isText) typedIn.current = event.currentTarget;
    },
    onOpenChange: (open: boolean, { reason, cancel }: Details) => {
      const isTyped = typedIn.current?.isConnected && reason === 'outside-press';
      if (!open && (isTyped || (isBusy && reason !== 'imperative-action'))) return cancel();
      onOpenChange?.(open);
    },
  };
}
