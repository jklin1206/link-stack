'use client';
import { Toggle } from '@base-ui/react/toggle';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import './ToggleButton.css';

export type ToggleButtonProps = {
  /** The name stays the same when it is on. The look shows the state. */
  label: string;
  icon?: IconName;
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  disabled?: boolean;
};

export function ToggleButton({ label, icon, pressed, onChange, disabled }: ToggleButtonProps) {
  return (
    <Toggle
      className="part-box part-toggle-button"
      pressed={pressed}
      disabled={disabled}
      onPressedChange={(next) => onChange(next)}
    >
      {icon && <Icon name={icon} />}
      {label}
    </Toggle>
  );
}
