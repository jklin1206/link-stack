'use client';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import './ButtonGroup.css';

export type ButtonGroupProps = {
  /** What the actions work on, for screen readers. */
  label: string;
  /** Two to four actions of the same weight. */
  actions: {
    label: string;
    icon?: IconName;
    /** Shows only the icon. */
    iconOnly?: boolean;
    disabled?: boolean;
    onPress: () => void;
  }[];
};

export function ButtonGroup({ label, actions }: ButtonGroupProps) {
  return (
    <div className="part-box part-button-group" role="group" aria-label={label}>
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          aria-label={action.iconOnly ? action.label : undefined}
          title={action.iconOnly ? action.label : undefined}
          onClick={action.onPress}
        >
          {action.icon && <Icon name={action.icon} />}
          {!action.iconOnly && action.label}
        </button>
      ))}
    </div>
  );
}
