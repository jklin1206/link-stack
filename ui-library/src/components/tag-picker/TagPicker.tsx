'use client';
import type { ReactElement } from 'react';
import { Icon, Tag, type Tone } from '../../base/Controls';
import { PickButton, PickMenu, type PickMenuProps } from '../../base/PickMenu';
import './TagPicker.css';

export type Label = { id: string; label: string; tone?: Tone };

export type TagPickerProps = {
  tags: Label[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** With it, the typed words can become a new tag. Add it to `tags` and `value`. */
  onCreate?: (label: string) => void;
  /** `inline` shows the chosen tags with a button to add more. */
  look?: 'button' | 'inline';
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the focus goes on close when the trigger is gone, such as with its row. */
  returnTo?: PickMenuProps['returnTo'];
  label?: string;
};

export function TagPicker({
  tags,
  value,
  onChange,
  onCreate,
  look = 'button',
  trigger,
  open,
  onOpenChange,
  returnTo,
  label = 'Tags',
}: TagPickerProps) {
  const chosen = tags.filter((tag) => value.includes(tag.id));
  const menu = (button: ReactElement<Record<string, unknown>>) => (
    <PickMenu
      label={label}
      many
      chosen={value}
      onPick={(id) =>
        onChange(value.includes(id) ? value.filter((each) => each !== id) : [...value, id])
      }
      options={tags.map((tag) => ({
        id: tag.id,
        label: tag.label,
        mark: <span className="part-tag-dot" data-tone={tag.tone ?? 'plain'} />,
      }))}
      onCreate={onCreate}
      {...(open !== undefined && { open })}
      {...(onOpenChange && { onOpenChange })}
      returnTo={returnTo}
      trigger={button}
    />
  );
  if (look === 'button') {
    return menu(
      trigger ?? (
        <PickButton label={label} icon="tag">
          {chosen.length ? chosen.map((tag) => tag.label).join(', ') : 'No tags'}
        </PickButton>
      ),
    );
  }
  return (
    <div className="part-box part-tags">
      {chosen.map((tag) => (
        <span key={tag.id} className="part-tags-one">
          <Tag tone={tag.tone}>{tag.label}</Tag>
          <button
            type="button"
            aria-label={`Remove ${tag.label}`}
            onClick={() => onChange(value.filter((each) => each !== tag.id))}
          >
            <Icon name="cross" />
          </button>
        </span>
      ))}
      {menu(
        trigger ?? (
          <button type="button" className="part-tags-add" aria-label="Add a tag">
            <Icon name="add" />
            {chosen.length === 0 && 'Add tag'}
          </button>
        ),
      )}
    </div>
  );
}
