'use client';
import { Button, Icon } from '../../base/Controls';
import { Menu, type MenuEntry } from '../menu/Menu';
import './SplitButton.css';

export type SplitButtonProps = {
  /** The action that most people want. */
  label: string;
  onPress: () => void;
  /** Other ways to do the same thing. */
  others: MenuEntry[];
  busy?: boolean;
  disabled?: boolean;
};

export function SplitButton({ label, onPress, others, busy, disabled }: SplitButtonProps) {
  return (
    <div className="part-box part-split-button" role="group" aria-label={label}>
      <Button busy={busy} disabled={disabled} onClick={onPress}>
        {label}
      </Button>
      <Menu
        align="end"
        items={others}
        off={busy}
        trigger={
          // Not `disabled` while busy: the focus comes back here from the menu, and needs a place.
          <Button
            aria-label={`More ways to ${label.toLowerCase()}`}
            aria-disabled={busy || undefined}
            disabled={disabled}
          >
            <Icon name="down" />
          </Button>
        }
      />
    </div>
  );
}
