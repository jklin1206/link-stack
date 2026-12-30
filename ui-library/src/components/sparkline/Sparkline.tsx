'use client';
import { missing } from '../format/format';
import '../../base/base.css';
import './Sparkline.css';

export type SparklineProps = {
  /** What it says in words, such as "Up from 40 to 62 in six weeks". */
  label: string;
  values: number[];
};

const [width, height, edge] = [96, 28, 4];

export function Sparkline({ label, values }: SparklineProps) {
  if (!values.length) {
    return (
      <span className="part-sparkline" role="img" aria-label={`${label}. No data.`}>
        {missing}
      </span>
    );
  }
  const [low, high] = [Math.min(...values), Math.max(...values)];
  // Values that never change run through the middle, and zeros along the floor.
  const level = high === low && low !== 0 ? 0.5 : undefined;
  const points = values.map((value, at) => [
    values.length === 1 ? width / 2 : edge + (at / (values.length - 1)) * (width - 2 * edge),
    height - edge - (level ?? (value - low) / (high - low || 1)) * (height - 2 * edge),
  ]);
  const [endX, endY] = points.at(-1)!;
  return (
    <svg
      className="part-sparkline"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
    >
      <polyline points={points.map((point) => point.join(',')).join(' ')} />
      <circle cx={endX} cy={endY} r={3} />
    </svg>
  );
}
