'use client';
import { SwapIcon, type ButtonProps } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import { Tooltip } from '../tooltip/Tooltip';
import './IconButton.css';

export type IconButtonProps = Omit<ButtonProps, 'children' | 'icon' | 'once' | 'busy' | 'quiet'> & {
  icon: IconName;
  /** What it does, in one or two words. It shows as a tooltip, and screen readers say it. */
  label: string;
  /** Keeps the focus when it goes off, such as an arrow at the end of a list. */
  stays?: boolean;
  /** Shows the word beside the icon, as in a menu. With `phone`, only on a narrow screen. */
  showLabel?: boolean | 'phone';
};

export function IconButton({
  icon,
  label,
  danger,
  stays,
  showLabel,
  disabled: isOff,
  reason,
  onClick,
  ...rest
}: IconButtonProps) {
  const disabled = isOff || reason !== undefined;
  const isReachable = stays || reason !== undefined;
  return (
    <Tooltip
      text={reason ? `${label}. ${reason}` : label}
      off={showLabel === true && reason === undefined}
      onPress={reason !== undefined}
    >
      <button
        type="button"
        aria-label={label}
        {...rest}
        disabled={disabled && !isReachable}
        aria-disabled={(disabled && isReachable) || undefined}
        {...(reason !== undefined && { 'aria-description': reason })}
        onClick={disabled ? undefined : onClick}
        className="part-box part-icon-button"
        data-danger={danger ? '' : undefined}
        data-word={showLabel === 'phone' ? 'phone' : showLabel ? '' : undefined}
      >
        <SwapIcon name={icon} />
        {showLabel && <span>{label}</span>}
      </button>
    </Tooltip>
  );
}
