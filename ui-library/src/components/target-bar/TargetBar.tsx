'use client';
import { format } from '../format/format';
import { Skeleton } from '../skeleton/Skeleton';
import '../../base/base.css';
import './TargetBar.css';

export type TargetBarProps = {
  /** Such as "Won in January". */
  label: string;
  /** What is in. */
  won: number;
  /** What will probably come on top of it. */
  likely?: number;
  target: number;
  currency?: string;
  loading?: boolean;
};

export function TargetBar({
  label,
  won,
  likely = 0,
  target,
  currency = 'USD',
  loading,
}: TargetBarProps) {
  if (loading) return <Skeleton shape="card" count={1} label={`Loading ${label}`} />;
  const whole = Math.max(target, won + likely, 1);
  const share = (value: number) => `${(Math.max(0, value) / whole) * 100}%`;
  const short = target - won - likely;
  // All the amounts of the bar are written alike.
  const figures = [won, likely, target, Math.abs(short), Math.abs(won - target)];
  const isShort = Math.max(...figures) >= 100_000;
  const say = format.alike(figures, {
    style: 'currency',
    currency,
    ...(isShort && { notation: 'compact', maximumFractionDigits: 1 }),
  });
  const reading =
    target <= 0
      ? 'No target set'
      : won >= target
        ? `Target reached, ${say(won - target)} over`
        : short <= 0
          ? `On track to pass by ${say(-short)}`
          : `${say(short)} short of the target`;
  return (
    <figure className="part-box part-target" aria-label={label}>
      <figcaption>
        <span>{label}</span>
        <p>
          <strong>{say(won)}</strong>
          {target > 0 && ` of ${say(target)}`}
        </p>
      </figcaption>
      <div
        className="part-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(won, target)}
        aria-valuetext={`${say(won)} won of ${say(target)}, ${say(likely)} likely. ${reading}.`}
      >
        <span style={{ width: share(won) }} />
        {likely > 0 && <span data-likely style={{ width: share(likely) }} />}
        {whole > target && <i style={{ left: share(target) }} />}
      </div>
      <ul aria-hidden="true">
        <li data-key="won">Won {say(won)}</li>
        {likely > 0 && <li data-key="likely">Likely {say(likely)}</li>}
        <li data-reading={target > 0 && (short <= 0 || won >= target) ? 'ok' : 'short'}>
          {reading}
        </li>
      </ul>
    </figure>
  );
}
