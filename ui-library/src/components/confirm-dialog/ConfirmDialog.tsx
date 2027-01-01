'use client';
import { AlertDialog as Base } from '@base-ui/react/alert-dialog';
import {
  useCallback,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { Button, Status } from '../../base/Controls';
import { TextField } from '../text-field/TextField';
import { givesFocusBack } from '../../base/keyboard';
import { driftFromPress } from '../../base/motion';
import { usePortal } from '../../base/portal';
import { keepsFocus, useSafeClose } from '../../base/useSafeClose';
import { useTasks } from '../../base/useTasks';
import '../dialog/Dialog.css';

export type ConfirmDialogProps = {
  /** The button that opens it. Leave it out to open it from the app with `open`. */
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The question with the real name in it, such as "Delete Order 4021?". */
  title: string;
  /** What is lost, or who is told. */
  line: string;
  /** The verb again, such as "Delete". Never "OK" or "Yes". */
  action: string;
  /** Red, for something that cannot be undone. */
  danger?: boolean;
  /** The person types this name first. Only for a loss that is large, such as a whole workspace. */
  typed?: string;
  /** What is about to happen, a line each: to whom, how many, how much. A missing value is a dash. */
  summary?: { label: string; value?: ReactNode }[] | undefined;
  /** False while a number is still counted. The button waits, and says `reason`. */
  ready?: boolean | undefined;
  /** Why it waits, such as "Counting the recipients". Its line has its room from the start. */
  reason?: string | undefined;
  /** Where the focus goes on close when what opened it is gone. Without it, the nearest neighbor. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  title,
  line,
  action,
  danger,
  typed,
  summary,
  ready,
  reason,
  returnTo,
  onConfirm,
}: ConfirmDialogProps) {
  const portal = usePortal();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const actions = useRef<Base.Root.Actions>(null);
  const [text, setText] = useState('');
  const [isWrong, setWrong] = useState(false);
  const write = (next: string) => {
    setText(next);
    setWrong(false);
  };
  const close = useSafeClose((next) => {
    if (!next) write('');
    onOpenChange?.(next);
  }, isBusy('confirm'));
  const isWaiting = ready === false;
  const cancel = useRef<HTMLButtonElement>(null);
  const box = useCallback(
    (popup: HTMLDivElement | null) => {
      driftFromPress(popup);
      return givesFocusBack(popup, returnTo);
    },
    [returnTo],
  );
  const confirm = () => {
    if (isWaiting) return;
    if (typed !== undefined && text.trim() !== typed) return setWrong(true);
    void run('confirm', onConfirm, () => actions.current?.close());
  };
  return (
    <Base.Root open={open} onOpenChange={close.onOpenChange} actionsRef={actions}>
      {trigger && <Base.Trigger render={trigger} />}
      <Base.Portal container={portal}>
        <Base.Backdrop className="part-veil" {...keepsFocus} />
        <Base.Popup
          ref={box}
          className="part-box part-dialog"
          // The key that opened it, pressed once more, must not do the thing.
          initialFocus={typed === undefined ? cancel : true}
        >
          <Base.Title>{title}</Base.Title>
          <div className="part-body part-soft-edge">
            <Base.Description className="part-line">{line}</Base.Description>
            {summary && (
              <dl className="part-summary">
                {summary.map((each) => (
                  <div key={each.label}>
                    <dt>{each.label}</dt>
                    <dd>{each.value ?? '—'}</dd>
                  </div>
                ))}
              </dl>
            )}
            {typed !== undefined && (
              <form
                noValidate
                className="part-body"
                onSubmit={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  confirm();
                }}
              >
                <TextField
                  label={`Type ${typed}`}
                  value={text}
                  onChange={write}
                  autoComplete="off"
                  problem={isWrong ? `Type it exactly: ${typed}` : undefined}
                />
              </form>
            )}
          </div>
          {ready !== undefined && (
            <p className="part-wait" role="status">
              {isWaiting && reason}
            </p>
          )}
          <div className="part-foot">
            <Status problem={failure('confirm')}>{null}</Status>
            <Base.Close ref={cancel} render={<Button quiet disabled={isBusy('confirm')} />}>
              Cancel
            </Base.Close>
            <Button
              once
              danger={danger}
              busy={isBusy('confirm')}
              onClick={confirm}
              {...(ready !== undefined && {
                reason: isWaiting ? (reason ?? 'Not ready yet') : undefined,
              })}
            >
              {action}
            </Button>
          </div>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
