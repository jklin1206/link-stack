'use client';
import type { ReactElement } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Problem } from '../../base/Controls';
import { PickButton, PickMenu, type PickMenuProps } from '../../base/PickMenu';
import { useInstant } from '../../base/useInstant';
import './AssignMenu.css';

export type Teammate = { id: string; name: string; src?: string; hint?: string };

export type AssignMenuProps = {
  people: Teammate[];
  /** Who has it now. Leave it out when no one does. */
  value?: string | undefined;
  /** The choice shows at once. A rejected promise brings the old one back and says why. */
  onChange: (id: string | undefined) => void | Promise<void>;
  /** The id of the person who uses the app. They come first. */
  me?: string;
  /** Only the picture shows. */
  compact?: boolean;
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the focus goes on close when the trigger is gone, such as with its row. */
  returnTo?: PickMenuProps['returnTo'];
  label?: string;
  align?: 'start' | 'center' | 'end';
};

const nobody = 'part-nobody';
const mark = (each: Teammate | undefined) =>
  each ? (
    <Avatar name={each.name} size="small" {...(each.src && { src: each.src })} />
  ) : (
    <span className="part-unassigned" aria-hidden="true" />
  );

export function AssignMenu({
  people,
  value,
  onChange,
  me,
  compact,
  trigger,
  open,
  onOpenChange,
  returnTo,
  label = 'Assign to',
  align,
}: AssignMenuProps) {
  const owner = useInstant(value, onChange);
  const person = people.find((each) => each.id === owner.shown);
  const sorted = [...people].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  return (
    <>
      <PickMenu
        label={label}
        chosen={[owner.shown ?? nobody]}
        onPick={(id) => void owner.set(id === nobody ? undefined : id)}
        options={[
          ...sorted.map((each) => ({
            id: each.id,
            label: each.id === me ? `${each.name} (you)` : each.name,
            mark: mark(each),
            words: each.id === me ? 'me' : '',
            ...(each.hint && { hint: each.hint }),
          })),
          { id: nobody, label: 'No one', mark: mark(undefined), words: 'unassign nobody' },
        ]}
        {...(open !== undefined && { open })}
        {...(onOpenChange && { onOpenChange })}
        returnTo={returnTo}
        {...(align && { align })}
        trigger={
          trigger ?? (
            <PickButton label={label} compact={compact} mark={mark(person)}>
              {person?.name ?? 'Unassigned'}
            </PickButton>
          )
        }
      />
      {owner.failure && <Problem>{owner.failure}</Problem>}
    </>
  );
}
