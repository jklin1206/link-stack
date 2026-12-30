'use client';
import { Field as Base } from '@base-ui/react/field';
import { useState } from 'react';
import { Address, Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import './TagField.css';

export type TagFieldProps = Omit<FieldProps, 'name'> & {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  /** Says what is wrong with a value, such as "That is not an email". */
  check?: (value: string) => string | undefined;
};

const marksIn = (text: string) => text.split(/[,;\n]/).length;

export function TagField({
  values,
  onChange,
  placeholder,
  check,
  problem,
  ...field
}: TagFieldProps) {
  const [text, setText] = useState('');
  const [refused, setRefused] = useState<string>();

  const add = (typed: string) => {
    const parts = typed.split(/[,;\n]/).map((part) => part.trim());
    const next = [...new Set(parts)].filter((part) => part && !values.includes(part));
    const wrong = next.filter((part) => check?.(part));
    setRefused(wrong.map((part) => check?.(part)).join(' ') || undefined);
    setText(wrong.join(', '));
    const good = next.filter((part) => !check?.(part));
    if (good.length) onChange([...values, ...good]);
  };

  return (
    <Field {...field} problem={refused ?? problem}>
      <div className="part-input part-tags">
        {values.map((value) => (
          <span key={value} className="part-chip">
            <span>
              <Address>{value}</Address>
            </span>
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((other) => other !== value))}
            >
              <Icon name="cross" />
            </button>
          </span>
        ))}
        <Base.Control
          value={text}
          placeholder={values.length ? undefined : placeholder}
          onValueChange={(next) => {
            // The problem stays while the text is still wrong, and goes the moment it is right.
            if (refused) setRefused(next.trim() ? check?.(next.trim()) : undefined);
            if (marksIn(next) > marksIn(text)) add(next);
            else setText(next);
          }}
          onBlur={() => add(text)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && text.trim()) {
              event.preventDefault();
              add(text);
            }
            if (event.key === 'Backspace' && !text) onChange(values.slice(0, -1));
          }}
        />
      </div>
    </Field>
  );
}
