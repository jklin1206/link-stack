'use client';
import type { ReactElement } from 'react';
import { Icon } from '../../base/Controls';
import { PickButton, PickMenu, type PickMenuProps } from '../../base/PickMenu';
import './PriorityMark.css';

export type Priority = 'urgent' | 'high' | 'normal' | 'low';

const names: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  normal: 'Normal',
  low: 'Low',
};
export const priorities = Object.keys(names) as Priority[];

/** A shape and a color for how much it matters. It has words for screen readers. */
export function PriorityMark({ priority, words }: { priority: Priority; words?: boolean }) {
  return (
    <span className="part-priority" data-level={priority}>
      {priority === 'urgent' ? (
        <Icon name="urgent" />
      ) : (
        <svg className="part-icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 13v-2.5" />
          <path d="M8 13V7" data-off={priority === 'low' ? '' : undefined} />
          <path d="M12.5 13V3.5" data-off={priority === 'high' ? undefined : ''} />
        </svg>
      )}
      <span className={words ? undefined : 'part-hidden'}>
        {names[priority]}
        {!words && ' priority'}
      </span>
    </span>
  );
}

export type PriorityMenuProps = {
  value: Priority;
  onChange: (value: Priority) => void;
  compact?: boolean;
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the focus goes on close when the trigger is gone, such as with its row. */
  returnTo?: PickMenuProps['returnTo'];
  label?: string;
  align?: 'start' | 'center' | 'end';
};

export function PriorityMenu({
  value,
  onChange,
  compact,
  trigger,
  open,
  onOpenChange,
  returnTo,
  label = 'Priority',
  align,
}: PriorityMenuProps) {
  return (
    <PickMenu
      label={label}
      search={false}
      chosen={[value]}
      onPick={(id) => onChange(id as Priority)}
      options={priorities.map((id) => ({
        id,
        label: names[id],
        mark: (
          <span aria-hidden="true">
            <PriorityMark priority={id} />
          </span>
        ),
      }))}
      {...(open !== undefined && { open })}
      {...(onOpenChange && { onOpenChange })}
      returnTo={returnTo}
      {...(align && { align })}
      trigger={
        trigger ?? (
          <PickButton label={label} compact={compact} mark={<PriorityMark priority={value} />}>
            {names[value]}
          </PickButton>
        )
      }
    />
  );
}
