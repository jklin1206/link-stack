import type { FigureKind } from './figure';
import { format, missing } from '../components/format/format';

const places = (value: number, most: number) => {
  let at = 0;
  while (at < most && Math.abs(value * 10 ** at - Math.round(value * 10 ** at)) > 1e-7) at += 1;
  return at;
};

/** Writes the numbers of one column, all with as many decimals as the one that needs the most. */
export function columnFigures(values: unknown[], kind: FigureKind, currency?: string) {
  const known = values.filter((value): value is number => Number.isFinite(value));
  const isShare = kind === 'percent' || kind === 'change';
  const most = kind === 'money' ? 2 : isShare ? 1 : 3;
  const digits = Math.max(0, ...known.map((value) => places(isShare ? value * 100 : value, most)));
  /** Money with cents takes as many decimals as its currency has. */
  const fixed =
    kind === 'money' && digits
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  return (value: unknown) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return missing;
    if (kind === 'money') {
      return format.number(value, { style: 'currency', currency: currency ?? 'USD', ...fixed });
    }
    // A share too near to nothing or to all of it is written as such.
    if (kind === 'percent' && value > 0 && (value < 0.001 || (value > 0.999 && value < 1))) {
      return format.percent(value);
    }
    return format.number(value, {
      ...fixed,
      ...(isShare && { style: 'percent' }),
      ...(kind === 'change' && { signDisplay: 'exceptZero' }),
    });
  };
}
