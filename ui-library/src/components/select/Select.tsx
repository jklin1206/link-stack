'use client';
import { Select as Base } from '@base-ui/react/select';
import { Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import type { IconName } from '../../base/icons';
import { usePortal } from '../../base/portal';
import './Select.css';

export type SelectOption = {
  value: string;
  label: string;
  /** A second line in the list. */
  line?: string;
  disabled?: boolean;
};

export type SelectProps = FieldProps & {
  options: SelectOption[];
  value?: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
};

export function Select({
  options,
  value,
  onChange,
  placeholder = 'Choose',
  icon,
  ...field
}: SelectProps) {
  const portal = usePortal();
  return (
    <Field {...field} isGroup>
      <Base.Root
        items={options}
        value={value ?? null}
        disabled={field.disabled}
        modal={false}
        onValueChange={(next) => next !== null && onChange(next)}
      >
        <Base.Trigger className="part-input part-select">
          {icon && <Icon name={icon} />}
          <Base.Value placeholder={placeholder} />
          <Icon name="down" />
        </Base.Trigger>
        <Base.Portal container={portal}>
          <Base.Positioner
            className="part-positioner"
            sideOffset={6}
            alignItemWithTrigger={false}
            align="start"
          >
            <Base.Popup className="part-box part-popup part-select-popup">
              <Base.List>
                {options.map((option) => (
                  <Base.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    className="part-item"
                  >
                    <span>
                      <Base.ItemText render={<span />}>{option.label}</Base.ItemText>
                      {option.line && <span className="part-line">{option.line}</span>}
                    </span>
                    <Base.ItemIndicator className="part-last">
                      <Icon name="check" />
                    </Base.ItemIndicator>
                  </Base.Item>
                ))}
              </Base.List>
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </Field>
  );
}
