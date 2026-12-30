'use client';
import { useRef, useState } from 'react';
import { Button, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import { Menu } from '../menu/Menu';
import { useTasks } from '../../base/useTasks';
import { format } from '../format/format';
import { useLeaving } from '../../base/useLeaving';
import './BulkBar.css';

export type BulkBarProps = {
  /** How many are chosen. At zero the bar goes away. */
  count: number;
  onClear: () => void;
  /** Offers the whole list, such as "Choose all 148". The person sees the number before the press. */
  all?: { total: number; onChoose: () => void };
  /** Put the most used first. Three show, and the rest go behind the dots. */
  actions: {
    label: string;
    icon?: IconName;
    quiet?: boolean;
    onPress: () => void | Promise<void>;
  }[];
};

/** Put it at the end of the box that scrolls. It stays at the bottom of the view. */
export function BulkBar({ count, onClear, all, actions }: BulkBarProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const clear = useRef<HTMLButtonElement>(null);
  const { isShown, isLeaving } = useLeaving(count > 0);
  // What it said last stays while it fades.
  const [said, setSaid] = useState(count);
  if (count > 0 && count !== said) setSaid(count);
  if (!isShown) return null;
  const [shown, rest] = [actions.slice(0, 3), actions.slice(3)];
  const isWaiting = actions.some((action) => isBusy(action.label));
  return (
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- Its buttons take the focus.
    <div
      className="part-box part-bulk"
      role="toolbar"
      aria-label="Chosen items"
      data-part-clear=""
      data-leaving={isLeaving ? '' : undefined}
      inert={isLeaving}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || isWaiting) return;
        if (!event.currentTarget.contains(event.target as Node)) return;
        event.stopPropagation();
        onClear();
      }}
    >
      <span aria-live="polite">{format.count(said)} chosen</span>
      <IconButton
        ref={clear}
        icon="cross"
        label="Choose none"
        disabled={isWaiting}
        onClick={onClear}
      />
      {all && (
        <button
          type="button"
          className="part-all"
          disabled={isWaiting}
          onClick={() => {
            all.onChoose();
            clear.current?.focus();
          }}
        >
          Choose all {format.count(all.total)}
        </button>
      )}
      {shown.map((action) => (
        <Button
          key={action.label}
          once
          quiet={action.quiet}
          icon={action.icon}
          busy={isBusy(action.label)}
          disabled={isWaiting && !isBusy(action.label)}
          onClick={() => run(action.label, action.onPress)}
        >
          {action.label}
        </Button>
      ))}
      {rest.length > 0 && (
        <Menu
          side="top"
          align="end"
          trigger={<IconButton icon="more" label="More" disabled={isWaiting} />}
          items={rest.map(({ label, icon, onPress }) => ({
            label,
            ...(icon && { icon }),
            onPress: () => void run(label, onPress),
          }))}
        />
      )}
      {actions.map(
        ({ label }) => failure(label) && <Problem key={label}>{failure(label)}</Problem>,
      )}
    </div>
  );
}
