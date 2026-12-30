'use client';
import { format } from '../format/format';
import '../../base/base.css';
import './UsageMeter.css';

export type UsageMeterProps = {
  label: string;
  used: number;
  limit: number;
  /** What is counted, such as "seats" or "runs". */
  unit: string;
  /** When it starts again, or what happens at the limit. */
  line?: string;
};

const nearlyFull = 0.85;

export function UsageMeter({ label, used, limit, unit, line }: UsageMeterProps) {
  // With nothing allowed, any use is all of it.
  const share = limit > 0 ? used / limit : used > 0 ? 1 : 0;
  const say = format.alike([used, limit]);
  const level = share >= 1 ? 'full' : share >= nearlyFull ? 'near' : 'fine';
  return (
    <div className="part-box part-meter" data-level={level}>
      <strong>{label}</strong>
      <span>
        {say(used)} of {say(limit)} {unit}
      </span>
      <div
        className="part-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={`${say(used)} of ${say(limit)} ${unit}`}
      >
        <div style={{ width: `${Math.min(share, 1) * 100}%` }} />
      </div>
      {(line || level !== 'fine') && (
        <p>
          {level === 'full' ? 'The limit is reached. ' : level === 'near' ? 'Nearly full. ' : ''}
          {line}
        </p>
      )}
    </div>
  );
}
