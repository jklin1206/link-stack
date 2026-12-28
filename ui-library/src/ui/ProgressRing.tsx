'use client';
import './base.css';
import './ProgressRing.css';

export type ProgressRingProps = {
  label: string;
  value: number;
  max?: number;
  /** In the middle. Without it, the percent. */
  text?: string;
};

export function ProgressRing({ label, value, max = 100, text }: ProgressRingProps) {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const shown = text ?? `${Math.round(share * 100)}%`;
  return (
    <span
      className="part-box part-ring"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={shown}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" pathLength={1} />
        <circle cx="24" cy="24" r="21" pathLength={1} strokeDashoffset={1 - share} />
      </svg>
      <span>{shown}</span>
    </span>
  );
}
