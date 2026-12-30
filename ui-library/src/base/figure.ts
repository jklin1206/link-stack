import { format, missing } from '../components/format/format';

/** What a number in a report counts. A percent is a share, and a change is a share with its sign. */
export type FigureKind = 'number' | 'money' | 'percent' | 'change';

export function figure(
  value: number | null | undefined,
  kind: FigureKind = 'number',
  currency?: string,
) {
  if (value === null || value === undefined || !Number.isFinite(value)) return missing;
  if (kind === 'money') return format.money(value, currency);
  if (kind === 'percent') return format.percent(value);
  if (kind === 'change') return format.change(value);
  return format.number(value);
}

/** The same for a column or a row: every figure of it has the same number of decimals. */
export function figures(
  values: (number | null | undefined)[],
  kind: FigureKind = 'number',
  currency = 'USD',
) {
  const share = { style: 'percent', maximumFractionDigits: 1 } as const;
  const write = format.alike(
    values,
    kind === 'money'
      ? { style: 'currency', currency }
      : kind === 'percent'
        ? share
        : kind === 'change'
          ? { ...share, signDisplay: 'exceptZero' }
          : {},
  );
  return (value: number | null | undefined) => {
    // A little is "<0.1%" and nearly all is never 100%, as alone.
    const isEdge =
      kind === 'percent' && value && ((value > 0 && value < 0.001) || (value < 1 && value > 0.999));
    return isEdge ? figure(value, kind) : write(value);
  };
}
