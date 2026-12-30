'use client';
import { useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Dialog } from '../components/dialog/Dialog';
import { format } from '../components/format/format';
import { NumberField } from '../components/number-field/NumberField';
import { Failure } from './useTasks';

export type AmountDialogProps = {
  trigger?: ReactElement<Record<string, unknown>> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  title: string;
  line?: string | undefined;
  action: string;
  /** The most that makes sense, and the amount filled in at the start. */
  max: number;
  currency?: string | undefined;
  /** What the limit is, such as "owed". */
  limit: string;
  /** The other fields, under the amount. */
  children?: ReactNode;
  /** What is wrong in the other fields, checked on send. */
  check?: (() => string | undefined) | undefined;
  onSend: (amount: number) => void | Promise<void>;
  /** Where the focus goes on close when what opened it is gone. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
};

/** An amount with a sensible start and a limit, in a dialog. */
export function AmountDialog({
  trigger,
  open: given,
  onOpenChange,
  title,
  line,
  action,
  max,
  currency = 'USD',
  limit,
  children,
  check,
  onSend,
  returnTo,
}: AmountDialogProps) {
  const [own, setOwn] = useState(false);
  const open = given ?? own;
  const [typed, setTyped] = useState<number | null>();
  const [isTried, setTried] = useState(false);
  const amount = typed === undefined ? max : typed;
  const money = (value: number) => format.number(value, { style: 'currency', currency });
  const wrong =
    amount === null || amount <= 0
      ? 'Type an amount above zero.'
      : amount > max
        ? `At most ${money(max)} is ${limit}.`
        : undefined;
  return (
    <Dialog
      {...(trigger && { trigger })}
      open={open}
      onOpenChange={(next) => {
        setOwn(next);
        onOpenChange?.(next);
        if (next) {
          setTyped(undefined);
          setTried(false);
        }
      }}
      title={title}
      {...(line && { line })}
      returnTo={returnTo}
      action={{
        label: action,
        onPress: () => {
          setTried(true);
          const other = check?.();
          if (wrong || other) throw new Failure(wrong ? 'Check the amount.' : other!);
          return onSend(amount!);
        },
      }}
    >
      <NumberField
        label="Amount"
        format={{ style: 'currency', currency }}
        value={amount}
        onChange={setTyped}
        problem={isTried || (amount ?? 0) > max ? wrong : undefined}
        hint={
          amount !== null && amount < max
            ? `${money(max - amount)} of ${money(max)} stays ${limit}.`
            : `All that is ${limit}.`
        }
      />
      {children}
    </Dialog>
  );
}
