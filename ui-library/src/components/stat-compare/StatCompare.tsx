'use client';
import { figures, type FigureKind } from '../../base/figure';
import { format } from '../format/format';
import '../../base/base.css';
import './StatCompare.css';
import { FigureLink, Missing, type FigureLinkProps } from '../../base/Value';

export type StatCompareProps = FigureLinkProps & {
  label: string;
  /** Such as "December". */
  period: string;
  value: number | null;
  /** The period before. Leave it out when there is none. */
  before?: { period: string; value: number | null } | undefined;
  /** A percent is a share, such as 0.91, and its change is in points. */
  kind?: Exclude<FigureKind, 'change'>;
  currency?: string;
};

/** "Up $2,500 (3.1%) from November". The word says the direction, so it needs no sign or color. */
function changeOf({ value, before, kind, currency }: StatCompareProps) {
  if (!before) return 'No earlier period to compare';
  if (before.value === null) return `No figure for ${before.period}`;
  if (value === null) return 'No figure to compare';
  // Rounded, so 0.93 − 0.91 is 2 points and a float's dust is no change.
  const moved = Math.round((value - before.value) * 1e6) / 1e6;
  if (moved === 0) return `No change from ${before.period}`;
  const by = Math.abs(moved);
  let size: string;
  if (kind === 'percent') {
    const points = format.number(by * 100, { maximumFractionDigits: 1 });
    size = `${points} ${points === '1' ? 'point' : 'points'}`;
  } else {
    size = figures([value, before.value], kind, currency)(by);
    // From zero or less, a share of it means nothing.
    if (before.value > 0) size += ` (${format.change(by / before.value).replace('+', '')})`;
  }
  return `${moved > 0 ? 'Up' : 'Down'} ${size} from ${before.period}`;
}

export function StatCompare(props: StatCompareProps) {
  const { label, period, value, before, kind, currency, href, onOpen } = props;
  const write = figures([value, before?.value], kind, currency);
  const side = (name: string, of: number | null, link?: FigureLinkProps) => (
    <div>
      <dt>{name}</dt>
      <dd>
        {of === null || !Number.isFinite(of) ? (
          <Missing />
        ) : (
          <FigureLink {...link} name={`${label}, ${name}: ${write(of)}`}>
            {write(of)}
          </FigureLink>
        )}
      </dd>
    </div>
  );
  return (
    <div className="part-panel part-stat-compare">
      <p>{label}</p>
      <dl>
        {side(period, value, { href, onOpen })}
        {before && side(before.period, before.value)}
      </dl>
      <p className="part-stat-compare-change">{changeOf(props)}</p>
    </div>
  );
}
