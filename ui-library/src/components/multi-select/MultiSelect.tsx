'use client';
import { useRef } from 'react';
import { Combobox as Base } from '@base-ui/react/combobox';
import { Address, Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import { isEscape } from '../../base/isEscape';
import { usePortal } from '../../base/portal';
import type { SelectOption } from '../select/Select';
import '../select/Select.css';
import '../tag-field/TagField.css';

export type MultiSelectProps = FieldProps & {
  options: SelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  empty?: string;
};

export function MultiSelect({
  options,
  values,
  onChange,
  placeholder = 'Type to search',
  empty = 'Nothing found.',
  ...field
}: MultiSelectProps) {
  const portal = usePortal();
  const input = useRef<HTMLInputElement>(null);
  const chosen = values.flatMap((value) => options.find((option) => option.value === value) ?? []);
  return (
    <Field {...field}>
      <Base.Root
        multiple
        items={options}
        value={chosen}
        disabled={field.disabled}
        autoHighlight
        onInputValueChange={(_, change) => void isEscape(change)}
        onValueChange={(next, change) =>
          isEscape(change) || onChange(next.map((option) => option.value))
        }
      >
        <Base.InputGroup className="part-input part-tags">
          <Base.Chips render={<div style={{ display: 'contents' }} />}>
            {chosen.map((option) => (
              <Base.Chip key={option.value} className="part-chip" aria-label={option.label}>
                <span>
                  <Address>{option.label}</Address>
                </span>
                <Base.ChipRemove aria-label={`Remove ${option.label}`}>
                  <Icon name="cross" />
                </Base.ChipRemove>
              </Base.Chip>
            ))}
            <Base.Input ref={input} placeholder={values.length ? '' : placeholder} />
          </Base.Chips>
          {values.length > 1 && !field.disabled && (
            <button
              type="button"
              className="part-clear"
              onClick={() => {
                onChange([]);
                input.current?.focus();
              }}
            >
              Clear all
            </button>
          )}
        </Base.InputGroup>
        <Base.Portal container={portal}>
          <Base.Positioner className="part-positioner" sideOffset={6} align="start">
            <Base.Popup className="part-box part-popup part-select-popup">
              <Base.Empty className="part-none">{empty}</Base.Empty>
              <Base.List>
                {(option: SelectOption) => (
                  <Base.Item
                    key={option.value}
                    value={option}
                    disabled={option.disabled}
                    className="part-item"
                  >
                    {option.label}
                    <Base.ItemIndicator className="part-last">
                      <Icon name="check" />
                    </Base.ItemIndicator>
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
