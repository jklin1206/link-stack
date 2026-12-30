'use client';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import '../../base/keyboard';
import './SegmentedControl.css';

export type SegmentedControlProps = {
  /** What it changes, for screen readers. */
  label: string;
  /** Two to five short words. */
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedControl({ label, options, value, onChange }: SegmentedControlProps) {
  const name = useId();
  const root = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; width: number }>();

  useLayoutEffect(() => {
    const box = root.current!;
    const measure = () => {
      const chosen = box.querySelector<HTMLElement>('label:has(:checked)');
      if (chosen) setPlace({ left: chosen.offsetLeft, width: chosen.offsetWidth });
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(box);
    return () => sizes.disconnect();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The slide follows the choice.
  }, [value, options.length]);

  return (
    <div ref={root} className="part-box part-segments" role="radiogroup" aria-label={label}>
      {place && (
        <span
          className="part-slide"
          style={{ width: place.width, transform: `translateX(${place.left}px)` }}
        />
      )}
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
