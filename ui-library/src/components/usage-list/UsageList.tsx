'use client';
import { format } from '../format/format';
import '../../base/base.css';
import './UsageList.css';

export type UsageListProps = {
  items: {
    label: string;
    used: number;
    /** Leave it out for no limit. */
    limit?: number | undefined;
    unit: string;
    /** When it starts again, or what happens at the limit. */
    line?: string | undefined;
  }[];
};

/** Several meters in one grid: names, bars and counts line up whatever text they carry. */
export function UsageList({ items }: UsageListProps) {
  return (
    <ul className="part-box part-usage-list">
      {items.map((item) => {
        const share = item.limit ? item.used / item.limit : 0;
        const level = share >= 1 ? 'full' : share >= 0.85 ? 'near' : 'fine';
        const count = item.limit
          ? `${format.count(item.used)} of ${format.count(item.limit)} ${item.unit}`
          : `${format.count(item.used)} ${item.unit}, no limit`;
        const warning =
          level === 'full' ? 'The limit is reached. ' : level === 'near' ? 'Nearly full. ' : '';
        return (
          <li key={item.label} data-level={level}>
            <div>
              <strong>{item.label}</strong>
              {(item.line || warning) && (
                <span>
                  {warning}
                  {item.line}
                </span>
              )}
            </div>
            {item.limit !== undefined && (
              <div
                className="part-track"
                role="meter"
                aria-label={item.label}
                aria-valuemin={0}
                aria-valuemax={item.limit}
                aria-valuenow={Math.min(item.used, item.limit)}
                aria-valuetext={count}
              >
                <div style={{ width: `${Math.min(share, 1) * 100}%` }} />
              </div>
            )}
            <span>{count}</span>
          </li>
        );
      })}
    </ul>
  );
}
