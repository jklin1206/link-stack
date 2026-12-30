'use client';
import { useRef, useState, type ReactNode } from 'react';
import { Button, Icon } from '../../base/Controls';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import { Menu } from '../menu/Menu';
import { SearchField } from '../search-field/SearchField';
import './FilterBar.css';

export type Filter = {
  id: string;
  name: string;
  /** With `count`, people see what they get before they press. */
  options: { value: string; label: string; count?: number }[];
  /** Several options can be on, and a row fits when it has one of them. */
  many?: boolean;
};

export type FilterBarProps = {
  filters: Filter[];
  /** The chosen options of each filter. A filter without one is not shown. */
  values: Record<string, string[]>;
  onChange: (values: Record<string, string[]>) => void;
  search?: { value: string; onChange: (value: string) => void; placeholder: string };
  /** How many are left. */
  count?: number;
  /** Goes on the right, such as display options. */
  children?: ReactNode;
};

export function FilterBar({ filters, values, onChange, search, count, children }: FilterBarProps) {
  const [open, setOpen] = useState<string>();
  const add = useRef<HTMLButtonElement>(null);
  const isOn = ({ id }: Filter) => Boolean(values[id]?.length);
  const used = filters.filter((filter) => isOn(filter) || filter.id === open);
  const without = (id: string) =>
    Object.fromEntries(Object.entries(values).filter(([key]) => key !== id));
  const optionsOf = ({ id, options, many = false }: Filter) =>
    options.map(({ value, label, count: found }) => {
      const on = values[id] ?? [];
      const isChosen = on.includes(value);
      const next = isChosen ? on.filter((other) => other !== value) : [...on, value];
      return {
        label,
        many,
        checked: isChosen,
        ...(found !== undefined && { count: found }),
        onPress: () =>
          onChange(many && !next.length ? without(id) : { ...values, [id]: many ? next : [value] }),
      };
    });
  const read = ({ id, options }: Filter) => {
    const on = options.filter((option) => values[id]?.includes(option.value));
    return on.length > 2 ? `${on.length} chosen` : on.map(({ label }) => label).join(', ') || 'Any';
  };
  return (
    <div className="part-box part-filter-bar" role="group" aria-label="Filters">
      {search && (
        <div className="part-find">
          <SearchField {...search} {...(count !== undefined && { count })} />
        </div>
      )}
      <EdgeStrip className="part-filters">
        {used.map((filter) => (
          <span key={filter.id} className="part-used">
            <Menu
              trigger={
                <button type="button">
                  <span>{filter.name}</span> {read(filter)}
                </button>
              }
              items={optionsOf(filter)}
              onOpenChange={(isOpen) => {
                setOpen(isOpen ? filter.id : undefined);
                if (!isOpen && !isOn(filter)) requestAnimationFrame(() => add.current?.focus());
              }}
            />
            <button
              type="button"
              aria-label={`Remove ${filter.name}`}
              onClick={() => {
                onChange(without(filter.id));
                add.current?.focus();
              }}
            >
              <Icon name="cross" />
            </button>
          </span>
        ))}
        <Menu
          trigger={
            <Button quiet icon="filter" ref={add}>
              Filter
            </Button>
          }
          items={filters.map((filter) => ({ label: filter.name, items: optionsOf(filter) }))}
        />
        {used.length > 1 && (
          <button type="button" className="part-clear" onClick={() => onChange({})}>
            Clear
          </button>
        )}
      </EdgeStrip>
      {children && <div className="part-more">{children}</div>}
    </div>
  );
}
