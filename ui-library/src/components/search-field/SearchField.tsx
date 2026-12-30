'use client';
import { useRef } from 'react';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import './SearchField.css';

export type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  /** What it searches, such as "Search orders". It is the label too. */
  placeholder: string;
  /** How many match. Shown while there is text. */
  count?: number;
};

export function SearchField({ value, onChange, placeholder, count }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <label className="part-box part-search">
      <Icon name="search" />
      <input
        ref={input}
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !value) return;
          event.stopPropagation();
          onChange('');
        }}
      />
      <span className="part-count" aria-live="polite">
        {value && count !== undefined && count}
      </span>
      {value && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <Icon name="cross" />
        </button>
      )}
    </label>
  );
}
