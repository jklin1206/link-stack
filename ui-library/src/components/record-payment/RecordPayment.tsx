'use client';
import { useState, type ReactElement } from 'react';
import { AmountDialog } from '../../base/AmountDialog';
import { DateField } from '../date-field/DateField';
import { useToday, type Day } from '../../base/dates';
import { Select } from '../select/Select';
import { TextField } from '../text-field/TextField';

export type Payment = { amount: number; day: Day; method: string; note: string };

export type RecordPaymentProps = {
  trigger?: ReactElement<Record<string, unknown>> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** What is still owed. It fills the amount, and is the limit. */
  owed: number;
  currency?: string | undefined;
  /** Such as "INV-2027-014". */
  number: string;
  methods?: string[] | undefined;
  onRecord: (payment: Payment) => void | Promise<void>;
};

/** Money that arrived outside the app, such as a bank transfer. */
export function RecordPayment({
  owed,
  number,
  methods = ['Bank transfer', 'Card', 'Cash', 'Other'],
  onRecord,
  ...rest
}: RecordPaymentProps) {
  const today = useToday();
  const [day, setDay] = useState<Day>(today);
  const [method, setMethod] = useState(methods[0]!);
  const [note, setNote] = useState('');
  return (
    <AmountDialog
      {...rest}
      title="Record a payment"
      line={`Money that arrived for ${number}. Nothing is charged.`}
      action="Record payment"
      max={owed}
      limit="owed"
      onSend={async (amount) => {
        await onRecord({ amount, day, method, note });
        setNote('');
      }}
    >
      <DateField label="Received on" value={day} onChange={setDay} max={today} />
      <Select
        label="Paid by"
        value={method}
        onChange={setMethod}
        options={methods.map((each) => ({ value: each, label: each }))}
      />
      <TextField label="Note" optional value={note} onChange={setNote} />
    </AmountDialog>
  );
}
