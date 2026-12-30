'use client';
import { useEffect, useRef } from 'react';
import { Button } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { NumberField } from '../number-field/NumberField';
import { Select, type SelectOption } from '../select/Select';
import { TextField } from '../text-field/TextField';
import './ConditionBuilder.css';

export type ConditionField = {
  id: string;
  name: string;
  kind: 'text' | 'number' | 'choice';
  /** For a `choice`. */
  options?: SelectOption[];
};
export type Condition = {
  id: string;
  field: string;
  /** One of `is`, `not`, `has` (text), `more` and `less` (number). */
  test: string;
  /** Empty while the person has not filled it in. Leave such a row out of the search. */
  value: string;
};
export type Conditions = { match: 'all' | 'any'; rows: Condition[] };

export type ConditionBuilderProps = {
  fields: ConditionField[];
  value: Conditions;
  onChange: (value: Conditions) => void;
};

const tests = {
  text: [
    { value: 'has', label: 'contains' },
    { value: 'is', label: 'is' },
    { value: 'not', label: 'is not' },
  ],
  number: [
    { value: 'more', label: 'is more than' },
    { value: 'less', label: 'is less than' },
    { value: 'is', label: 'is' },
  ],
  choice: [
    { value: 'is', label: 'is' },
    { value: 'not', label: 'is not' },
  ],
};
const matches = [
  { value: 'all', label: 'and' },
  { value: 'any', label: 'or' },
];

export function ConditionBuilder({ fields, value, onChange }: ConditionBuilderProps) {
  const { match, rows } = value;
  const root = useRef<HTMLDivElement>(null);
  /** Where the focus goes once the rows have changed. */
  const next = useRef<string>(undefined);
  useEffect(() => {
    if (next.current) root.current?.querySelector<HTMLElement>(next.current)?.focus();
    next.current = undefined;
  });

  const set = (id: string, change: Partial<Condition>) =>
    onChange({ match, rows: rows.map((row) => (row.id === id ? { ...row, ...change } : row)) });
  const start = (field = fields[0]) => ({
    field: field?.id ?? '',
    test: tests[field?.kind ?? 'text'][0]!.value,
    value: '',
  });
  const add = () => {
    const id = String(Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1);
    next.current = 'li:last-child .part-select';
    onChange({ match, rows: [...rows, { id, ...start() }] });
  };
  return (
    <div ref={root} className="part-box part-conditions" role="group" aria-label="Conditions">
      {rows.length > 0 && (
        <ul>
          {rows.map((row, at) => {
            const field = fields.find(({ id }) => id === row.field);
            const kind = field?.kind ?? 'text';
            const name = `condition ${at + 1}`;
            const input = { label: `Value of ${name}`, hideLabel: true, value: row.value };
            return (
              <li key={row.id}>
                {at === 1 ? (
                  <Select
                    hideLabel
                    label="Join the conditions with"
                    options={matches}
                    value={match}
                    onChange={(to) => onChange({ match: to === 'any' ? 'any' : 'all', rows })}
                  />
                ) : (
                  <span>{at === 0 ? 'Where' : match === 'any' ? 'or' : 'and'}</span>
                )}
                <Select
                  hideLabel
                  label={`Field of ${name}`}
                  options={fields.map(({ id, name: label }) => ({ value: id, label }))}
                  value={row.field}
                  onChange={(to) =>
                    to !== row.field && set(row.id, start(fields.find(({ id }) => id === to)))
                  }
                />
                <Select
                  hideLabel
                  label={`Test of ${name}`}
                  options={tests[kind]}
                  value={row.test}
                  onChange={(test) => set(row.id, { test })}
                />
                {kind === 'choice' ? (
                  <Select
                    {...input}
                    options={field?.options ?? []}
                    onChange={(to) => set(row.id, { value: to })}
                  />
                ) : kind === 'number' ? (
                  <NumberField
                    {...input}
                    value={row.value === '' ? null : Number(row.value)}
                    onChange={(to) => set(row.id, { value: to === null ? '' : String(to) })}
                  />
                ) : (
                  <TextField {...input} onChange={(to) => set(row.id, { value: to })} />
                )}
                <IconButton
                  icon="cross"
                  label={`Remove ${name}`}
                  onClick={() => {
                    next.current = '.part-add';
                    onChange({ match, rows: rows.filter(({ id }) => id !== row.id) });
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
      <div className="part-under">
        <button type="button" className="part-add" onClick={add}>
          Add condition
        </button>
        {rows.length > 1 && (
          <Button
            quiet
            onClick={() => {
              next.current = '.part-add';
              onChange({ match, rows: [] });
            }}
          >
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
