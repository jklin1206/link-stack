'use client';
import type { ReactElement } from 'react';
import { Problem, type Tone } from '../../base/Controls';
import { PickButton, PickMenu, type PickMenuProps } from '../../base/PickMenu';
import { useInstant } from '../../base/useInstant';
import './StatusMenu.css';

export type Status = { id: string; label: string; tone?: Tone; hint?: string };

export type StatusMenuProps = {
  value: string;
  /** The choice shows at once. A rejected promise brings the old one back and says why. */
  onChange: (id: string) => void | Promise<void>;
  /** Leave it out for Open, Waiting and Closed. */
  statuses?: Status[];
  compact?: boolean;
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the focus goes on close when the trigger is gone, such as with its row. */
  returnTo?: PickMenuProps['returnTo'];
  label?: string;
  align?: 'start' | 'center' | 'end';
};

export const conversationStatuses: Status[] = [
  { id: 'open', label: 'Open', tone: 'busy' },
  { id: 'waiting', label: 'Waiting on customer', tone: 'you' },
  { id: 'closed', label: 'Closed', tone: 'ok' },
];

export const StatusDot = ({ tone = 'plain' }: { tone?: Tone | undefined }) => (
  <span className="part-status-dot" data-tone={tone} aria-hidden="true" />
);

export function StatusMenu({
  value,
  onChange,
  statuses = conversationStatuses,
  compact,
  trigger,
  open,
  onOpenChange,
  returnTo,
  label = 'Status',
  align,
}: StatusMenuProps) {
  const chosen = useInstant(value, onChange);
  const current = statuses.find((each) => each.id === chosen.shown);
  return (
    <>
      <PickMenu
        label={label}
        search={statuses.length > 6}
        chosen={[chosen.shown]}
        onPick={(id) => void chosen.set(id)}
        options={statuses.map((each) => ({
          id: each.id,
          label: each.label,
          mark: <StatusDot tone={each.tone} />,
          ...(each.hint && { hint: each.hint }),
        }))}
        {...(open !== undefined && { open })}
        {...(onOpenChange && { onOpenChange })}
        returnTo={returnTo}
        {...(align && { align })}
        trigger={
          trigger ?? (
            <PickButton label={label} compact={compact} mark={<StatusDot tone={current?.tone} />}>
              {current?.label ?? 'No status'}
            </PickButton>
          )
        }
      />
      {chosen.failure && <Problem>{chosen.failure}</Problem>}
    </>
  );
}
