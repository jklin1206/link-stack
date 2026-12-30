'use client';
import { Switch as Base } from '@base-ui/react/switch';
import { useId } from 'react';
import { Problem } from '../../base/Controls';
import '../../base/keyboard';
import { useTasks } from '../../base/useTasks';
import './Switch.css';

export type SwitchProps = {
  /** What is on when it is on, such as "Email me about late orders". */
  label: string;
  /** Hides the label from sight, for a row that shows the name itself. */
  hideLabel?: boolean;
  line?: string;
  checked: boolean;
  /** It takes effect at once. With a promise, the switch moves first and goes back if it fails. */
  onChange: (checked: boolean) => void | Promise<void>;
  disabled?: boolean;
};

export function Switch({ label, hideLabel, line, checked, onChange, disabled }: SwitchProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const id = useId();
  return (
    <label className="part-box part-switch" data-off={disabled ? '' : undefined}>
      <span>
        <span id={id} className={hideLabel ? 'part-hidden' : undefined}>
          {label}
        </span>
        {line && (
          <span id={`${id}line`} className="part-line">
            {line}
          </span>
        )}
        {failure('save') && <Problem>{failure('save')}</Problem>}
      </span>
      <Base.Root
        className="part-track"
        aria-labelledby={id}
        aria-describedby={line && `${id}line`}
        checked={isBusy('save') ? !checked : checked}
        disabled={disabled}
        onCheckedChange={(next) => {
          if (!isBusy('save')) void run('save', () => onChange(next));
        }}
      >
        <Base.Thumb className="part-thumb" />
      </Base.Root>
    </label>
  );
}
