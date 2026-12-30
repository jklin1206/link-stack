'use client';
import { useState, type ReactElement } from 'react';
import { AmountDialog } from '../../base/AmountDialog';
import { Select } from '../select/Select';
import { TextField } from '../text-field/TextField';

export type RefundDialogProps = {
  trigger?: ReactElement<Record<string, unknown>> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** `refund` sends money back. `credit` lowers what is owed. */
  kind?: 'refund' | 'credit' | undefined;
  /** The most that can go back, or be taken off. */
  most: number;
  currency?: string | undefined;
  /** Who gets it. */
  customer: string;
  reasons?: string[] | undefined;
  onConfirm: (given: { amount: number; reason: string; note: string }) => void | Promise<void>;
};

export function RefundDialog({
  kind = 'refund',
  most,
  customer,
  reasons = ['Paid twice', 'Work not delivered', 'Wrong amount', 'Goodwill', 'Other'],
  onConfirm,
  ...rest
}: RefundDialogProps) {
  const [reason, setReason] = useState<string>();
  const [note, setNote] = useState('');
  const [isTried, setTried] = useState(false);
  const isRefund = kind === 'refund';
  return (
    <AmountDialog
      {...rest}
      title={isRefund ? 'Refund a payment' : 'Give credit'}
      line={
        isRefund
          ? `The money goes back to ${customer}. A refund cannot be undone.`
          : `${customer} owes less. No money moves.`
      }
      action={isRefund ? 'Send refund' : 'Give credit'}
      max={most}
      limit={isRefund ? 'refundable' : 'owed'}
      check={() => {
        setTried(true);
        return reason ? undefined : 'Choose a reason.';
      }}
      onSend={async (amount) => {
        await onConfirm({ amount, reason: reason!, note });
        setReason(undefined);
        setTried(false);
        setNote('');
      }}
    >
      <Select
        label="Reason"
        value={reason}
        onChange={setReason}
        problem={isTried && !reason ? 'Choose a reason.' : undefined}
        options={reasons.map((each) => ({ value: each, label: each }))}
      />
      <TextField label="Note to the customer" optional value={note} onChange={setNote} />
    </AmountDialog>
  );
}
