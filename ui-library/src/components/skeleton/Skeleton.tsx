'use client';
import '../../base/base.css';
import './Skeleton.css';

export type SkeletonProps = {
  /** The shape of what comes. */
  shape?: 'lines' | 'rows' | 'card';
  count?: number;
  /** What loads, for screen readers. */
  label?: string;
};

const widths = [72, 54, 63, 48, 68, 58];

export function Skeleton({ shape = 'lines', count = 3, label = 'Loading' }: SkeletonProps) {
  return (
    <div className="part-box part-skeleton" data-shape={shape} role="status" aria-label={label}>
      {Array.from({ length: count }, (_, at) => (
        <div key={at}>
          {shape === 'rows' && <i />}
          <span style={{ width: `${widths[at % widths.length]}%` }} />
        </div>
      ))}
    </div>
  );
}
