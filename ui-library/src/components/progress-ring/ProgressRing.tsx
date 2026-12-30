'use client';
import '../../base/base.css';
import './ProgressRing.css';

export type ProgressRingProps = {
  label: string;
  value: number;
  max?: number;
  /** In the middle. Without it, the percent. */
  text?: string;
  /** `large` is for the one job a card is about, and leaves a gap between done and to do. */
  size?: 'normal' | 'large';
};

const gap = 0.05;

export function ProgressRing({
  label,
  value,
  max = 100,
  text,
  size = 'normal',
}: ProgressRingProps) {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const shown = text ?? `${Math.round(share * 100)}%`;
  const left = share === 0 ? 1 : Math.max(0, 1 - share - 2 * gap);
  const isLarge = size === 'large';
  return (
    <span
      className="part-box part-ring"
      data-size={isLarge ? size : undefined}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={shown}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r="21"
          pathLength={1}
          {...(isLarge && {
            strokeDasharray: `${left} 2`,
            strokeDashoffset: share === 0 ? 0 : -share - gap,
            opacity: left === 0 ? 0 : 1,
          })}
        />
        <circle cx="24" cy="24" r="21" pathLength={1} strokeDashoffset={1 - share} />
      </svg>
      <span>{shown}</span>
    </span>
  );
}
