'use client';
import { Icon, Tag } from '../../base/Controls';
import { Select } from '../select/Select';
import './ImportMapping.css';

export type ImportMappingProps = {
  /** The columns in the file, with one or two real values. */
  columns: { name: string; samples: string[] }[];
  fields: { value: string; label: string; required?: boolean }[];
  /** The field for each column. "" leaves a column out. */
  mapping: Record<string, string>;
  onChange: (mapping: Record<string, string>) => void;
  /** Columns that the agent matched and the person has not looked at. */
  guessed?: string[];
};

/** The required fields that no column fills. */
export const missingFields = ({
  fields,
  mapping,
}: Pick<ImportMappingProps, 'fields' | 'mapping'>) =>
  fields.filter((field) => field.required && !Object.values(mapping).includes(field.value));

export function ImportMapping({
  columns,
  fields,
  mapping,
  onChange,
  guessed = [],
}: ImportMappingProps) {
  const missing = missingFields({ fields, mapping });
  return (
    <div className="part-panel part-mapping">
      <ul aria-label="Columns">
        {columns.map((column) => (
          <li key={column.name}>
            <div>
              <strong>{column.name}</strong>
              <span>{column.samples.join(', ')}</span>
            </div>
            <Icon name="arrowRight" />
            <Select
              hideLabel
              label={`Field for ${column.name}`}
              value={mapping[column.name] ?? ''}
              onChange={(field) =>
                onChange({
                  ...Object.fromEntries(
                    Object.entries(mapping).map(([name, value]) => [
                      name,
                      field && value === field ? '' : value,
                    ]),
                  ),
                  [column.name]: field,
                })
              }
              options={[{ value: '', label: 'Leave out' }, ...fields]}
            />
            <span className="part-guess">
              {guessed.includes(column.name) && mapping[column.name] && (
                <Tag tone="busy">Guess</Tag>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p role="status" data-missing={missing.length ? '' : undefined}>
        {missing.length
          ? `Still needed: ${missing.map((field) => field.label).join(', ')}`
          : 'Every needed field has a column.'}
      </p>
    </div>
  );
}
