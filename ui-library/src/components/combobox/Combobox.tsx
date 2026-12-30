'use client';
import { Combobox as Base } from '@base-ui/react/combobox';
import { Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import { isEscape } from '../../base/isEscape';
import { usePortal } from '../../base/portal';
import type { SelectOption } from '../select/Select';
import '../select/Select.css';
import './Combobox.css';

export type ComboboxProps = FieldProps & {
  options: SelectOption[];
  value?: string | undefined;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  empty?: string;
};

export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Type to search',
  empty = 'Nothing found.',
  ...field
}: ComboboxProps) {
  const portal = usePortal();
  return (
    <Field {...field}>
      <Base.Root
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        disabled={field.disabled}
        autoHighlight
        onInputValueChange={(_, change) => void isEscape(change)}
        onValueChange={(next, change) => isEscape(change) || onChange(next?.value)}
      >
        <Base.InputGroup className="part-input part-combobox">
          <Base.Input placeholder={placeholder} />
          <Base.Clear aria-label="Clear">
            <Icon name="cross" />
          </Base.Clear>
          <Base.Trigger aria-label="Show the list">
            <Icon name="down" />
          </Base.Trigger>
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
                    <span>
                      {option.label}
                      {option.line && <span className="part-line">{option.line}</span>}
                    </span>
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
