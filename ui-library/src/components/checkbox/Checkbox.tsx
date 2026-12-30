'use client';
import { Checkbox as Base } from '@base-ui/react/checkbox';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import './Checkbox.css';

export type CheckboxProps = {
  label: string;
  /** Hides the label from sight, for a row in a table. */
  hideLabel?: boolean;
  line?: string;
  /** `some`: a part of the things under it are chosen. */
  checked: boolean | 'some';
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Checkbox({ label, hideLabel, line, checked, onChange, disabled }: CheckboxProps) {
  return (
    <label className="part-box part-check" data-off={disabled ? '' : undefined}>
      <Base.Root
        className="part-tickbox"
        checked={checked === true}
        indeterminate={checked === 'some'}
        disabled={disabled}
        onCheckedChange={(next) => onChange(next)}
      >
        <Base.Indicator keepMounted>
          <Icon name={checked === 'some' ? 'minus' : 'check'} />
        </Base.Indicator>
      </Base.Root>
      <span className={hideLabel ? 'part-hidden' : undefined}>
        {label}
        {line && <span className="part-line">{line}</span>}
      </span>
    </label>
  );
}
