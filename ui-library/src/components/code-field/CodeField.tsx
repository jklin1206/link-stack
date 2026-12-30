'use client';
import { OTPField } from '@base-ui/react/otp-field';
import { Field, type FieldProps } from '../../base/Field';
import './CodeField.css';

export type CodeFieldProps = Omit<FieldProps, 'name'> & {
  value: string;
  onChange: (value: string) => void;
  /** Runs once the last digit is in, by hand or by paste. */
  onComplete?: (value: string) => void;
  length?: number;
};

export function CodeField({ value, onChange, onComplete, length = 6, ...field }: CodeFieldProps) {
  return (
    <Field {...field}>
      <OTPField.Root
        className="part-code"
        length={length}
        value={value}
        onValueChange={(next) => onChange(next)}
        onValueComplete={(next) => onComplete?.(next)}
      >
        {Array.from({ length }, (_, at) => (
          <OTPField.Input
            key={at}
            className="part-input"
            aria-label={at === 0 ? undefined : `Digit ${at + 1} of ${length}`}
          />
        ))}
      </OTPField.Root>
    </Field>
  );
}
