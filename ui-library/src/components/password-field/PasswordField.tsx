'use client';
import { Input } from '@base-ui/react/input';
import { useState } from 'react';
import { Field, type FieldProps } from '../../base/Field';
import { IconButton } from '../icon-button/IconButton';
import './PasswordField.css';

export type PasswordFieldProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
  /** `new-password` makes the browser offer a strong one. */
  autoComplete?: 'current-password' | 'new-password';
  /** Each rule of a new password. A rule gets a check once it is met. */
  rules?: { text: string; met: boolean }[];
};

export function PasswordField({
  value,
  onChange,
  autoComplete = 'current-password',
  rules,
  ...field
}: PasswordFieldProps) {
  const [isShown, setShown] = useState(false);
  return (
    <Field {...field}>
      <span className="part-input part-password">
        <Input
          type={isShown ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          spellCheck={false}
          autoCapitalize="off"
          onValueChange={(next) => onChange(next)}
        />
        <IconButton
          icon={isShown ? 'eyeOff' : 'eye'}
          label={isShown ? 'Hide password' : 'Show password'}
          onClick={() => setShown(!isShown)}
        />
      </span>
      {rules && (
        <ul className="part-password-rules">
          {rules.map(({ text, met }) => (
            <li key={text} data-met={met ? '' : undefined}>
              {text}
              <span className="part-hidden">{met ? ', met' : ', not met'}</span>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
