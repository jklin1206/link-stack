'use client';
import { Field as Base } from '@base-ui/react/field';
import { Field, type FieldProps } from '../../base/Field';
import './TextArea.css';

export type TextAreaProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** The height at the start. It grows with the text. */
  rows?: number;
  /** Shows how many characters are left near the end. */
  maxLength?: number;
};

const warnWithin = 40;

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 3,
  maxLength,
  hint,
  ...field
}: TextAreaProps) {
  const left = maxLength === undefined ? Infinity : maxLength - value.length;
  return (
    <Field {...field} hint={left <= warnWithin ? `${left} characters left` : hint}>
      <Base.Control
        className="part-input part-text-area"
        render={
          <textarea
            rows={rows}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
          />
        }
        value={value}
      />
    </Field>
  );
}
