'use client';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import '../../base/keyboard';
import './FilterChips.css';

export type FilterChipsProps = {
  /** What it filters, for screen readers. */
  label: string;
  options: { value: string; label: string; count?: number }[];
  /** The chosen ones. None means everything. */
  values: string[];
  onChange: (values: string[]) => void;
};

export function FilterChips({ label, options, values, onChange }: FilterChipsProps) {
  return (
    <EdgeStrip className="part-box part-filter-chips" role="group" aria-label={label}>
      {options.map((option) => {
        const isOn = values.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isOn}
            onClick={() =>
              onChange(
                isOn ? values.filter((value) => value !== option.value) : [...values, option.value],
              )
            }
          >
            {option.label}
            {option.count !== undefined && <span>{option.count}</span>}
          </button>
        );
      })}
      {values.length > 0 && (
        <button type="button" className="part-clear" onClick={() => onChange([])}>
          Clear
        </button>
      )}
    </EdgeStrip>
  );
}
