'use client';
import { Autocomplete as Base } from '@base-ui/react/autocomplete';
import { useState } from 'react';
import { Field, type FieldProps } from '../../base/Field';
import { isEscape } from '../../base/isEscape';
import { usePortal } from '../../base/portal';
import '../select/Select.css';
import './SuggestField.css';

export type SuggestFieldProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
  /** Words that people often write here. */
  suggestions: string[];
  placeholder?: string;
};

export function SuggestField({
  value,
  onChange,
  suggestions,
  placeholder,
  ...field
}: SuggestFieldProps) {
  const portal = usePortal();
  /** A text that was there before does not make the list shorter. */
  const [isTyping, setTyping] = useState(false);
  return (
    <Field {...field}>
      <Base.Root
        items={suggestions}
        value={value}
        disabled={field.disabled ?? false}
        openOnInputClick
        {...(!isTyping && { filter: null })}
        onOpenChange={(isOpen) => !isOpen && setTyping(false)}
        onValueChange={(next, change) => {
          if (isEscape(change)) return;
          setTyping(change.reason === 'input-change');
          onChange(next);
        }}
      >
        <Base.InputGroup className="part-input">
          <Base.Input placeholder={placeholder} autoComplete="off" />
        </Base.InputGroup>
        <Base.Portal container={portal}>
          <Base.Positioner className="part-positioner" sideOffset={6} align="start">
            <Base.Popup className="part-box part-popup part-select-popup part-suggestions">
              <Base.List>
                {(suggestion: string) => (
                  <Base.Item key={suggestion} value={suggestion} className="part-item">
                    {suggestion}
                  </Base.Item>
                )}
              </Base.List>
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </Field>
  );
}
