'use client';
import { Dialog as Base } from '@base-ui/react/dialog';
import { useCallback, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Button, Status } from '../../base/Controls';
import { givesFocusBack } from '../../base/keyboard';
import { driftFromPress } from '../../base/motion';
import { usePortal } from '../../base/portal';
import { keepsFocus, useSafeClose } from '../../base/useSafeClose';
import { useTasks } from '../../base/useTasks';
import './Dialog.css';

export type DialogProps = {
  /** The button that opens it. Leave it out to open it from the app with `open`. */
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  /** One sentence under the title. */
  line?: string;
  children?: ReactNode;
  /** The main button. The dialog closes when it works, and stays open when it fails. */
  action?: {
    label: string;
    onPress: () => void | Promise<void>;
    disabled?: boolean;
    /** False while a number is still counted. The button waits, and says `reason`. */
    ready?: boolean;
    /** Why it waits, such as "Counting the recipients". Its line has its room from the start. */
    reason?: string;
  };
  cancelLabel?: string;
  wide?: boolean;
  /** Where the focus goes on close when what opened it is gone. Without it, the nearest neighbor. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
};

export function Dialog({
  trigger,
  open,
  onOpenChange,
  title,
  line,
  children,
  action,
  cancelLabel = action ? 'Cancel' : 'Close',
  wide,
  returnTo,
}: DialogProps) {
  const portal = usePortal();
  const { isBusy, failure, run, clear } = useTasks({ forgets: true });
  const actions = useRef<Base.Root.Actions>(null);
  const close = useSafeClose(onOpenChange, isBusy('action'));
  const isWaiting = action?.ready === false;
  const box = useCallback(
    (popup: HTMLDivElement | null) => {
      driftFromPress(popup);
      return givesFocusBack(popup, returnTo);
    },
    [returnTo],
  );
  return (
    <Base.Root open={open} onOpenChange={close.onOpenChange} actionsRef={actions}>
      {trigger && <Base.Trigger render={trigger} />}
      <Base.Portal container={portal}>
        <Base.Backdrop className="part-veil" {...keepsFocus} />
        <Base.Popup
          ref={box}
          className="part-box part-dialog"
          data-wide={wide ? '' : undefined}
          onInput={(event) => {
            close.onInput(event);
            clear();
          }}
        >
          <form
            // The browser's own check would block the send and show its own words. The app says what
            // is wrong, with `problem` on a field.
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!action || action.disabled || isWaiting) return;
              void run('action', action.onPress, () => actions.current?.close());
            }}
          >
            <Base.Title>{title}</Base.Title>
            {line && <Base.Description className="part-line">{line}</Base.Description>}
            {children && <div className="part-body part-soft-edge">{children}</div>}
            {action?.ready !== undefined && (
              <p className="part-wait" role="status">
                {isWaiting && action.reason}
              </p>
            )}
            <div className="part-foot">
              <Status problem={failure('action')}>{null}</Status>
              <Base.Close render={<Button quiet disabled={isBusy('action')} />}>
                {cancelLabel}
              </Base.Close>
              {action && (
                <Button
                  type="submit"
                  disabled={action.disabled}
                  busy={isBusy('action')}
                  {...(action.ready !== undefined && {
                    reason: isWaiting ? (action.reason ?? 'Not ready yet') : undefined,
                  })}
                >
                  {action.label}
                </Button>
              )}
            </div>
          </form>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
