'use client';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup as Base } from '@base-ui/react/radio-group';
import { useId } from 'react';
import { Field, type FieldProps } from '../../base/Field';
import './RadioGroup.css';

export type RadioGroupProps = FieldProps & {
  options: { value: string; label: string; line?: string; disabled?: boolean }[];
  value?: string | undefined;
  onChange: (value: string) => void;
  /** Raised cards with room for a line of help. */
  cards?: boolean;
};

export function RadioGroup({ options, value, onChange, cards, ...field }: RadioGroupProps) {
  const id = useId();
  return (
    <Field {...field} isGroup>
      <Base
        className="part-radios"
        data-cards={cards ? '' : undefined}
        value={value ?? null}
        onValueChange={(next) => next !== null && onChange(next)}
      >
        {options.map((option) => (
          <label key={option.value} data-off={option.disabled ? '' : undefined}>
            <Radio.Root
              className="part-radio"
              value={option.value}
              disabled={option.disabled}
              aria-labelledby={`${id}${option.value}`}
              aria-describedby={option.line && `${id}${option.value}-line`}
            >
              <Radio.Indicator className="part-dot" />
            </Radio.Root>
            <span>
              <span id={`${id}${option.value}`}>{option.label}</span>
              {option.line && (
                <span id={`${id}${option.value}-line`} className="part-hint">
                  {option.line}
                </span>
              )}
            </span>
          </label>
        ))}
      </Base>
    </Field>
  );
}
