'use client';
import { Input } from '@base-ui/react/input';
import type { ComponentPropsWithRef } from 'react';
import { Icon } from '../../base/Controls';
import { Field, useSuggested, type FieldProps } from '../../base/Field';
import type { IconName } from '../../base/icons';

export type TextFieldProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  /** A unit or a fixed end, such as "kg" or ".com". */
  suffix?: string;
  /** People can read and copy it, not change it. Say why in the hint. */
  readOnly?: boolean;
  /** The value is a suggestion: focus chooses all of it, so the first key replaces it. */
  suggested?: boolean;
  /** The browser fills it in from this, such as "email". */
  autoComplete?: string;
} & Pick<ComponentPropsWithRef<'input'>, 'type' | 'inputMode' | 'required' | 'onBlur' | 'ref'>;

export function TextField({
  value,
  onChange,
  icon,
  suffix,
  label,
  hideLabel,
  hint,
  problem,
  optional,
  disabled,
  name,
  suggested,
  ...rest
}: TextFieldProps) {
  const chooses = useSuggested(suggested);
  return (
    <Field {...{ label, hideLabel, hint, problem, optional, disabled, name }}>
      <span className="part-input" data-read-only={rest.readOnly ? '' : undefined}>
        {icon && <Icon name={icon} />}
        <Input {...rest} {...chooses} value={value} onValueChange={(next) => onChange(next)} />
        {suffix && <span className="part-hint">{suffix}</span>}
      </span>
    </Field>
  );
}
