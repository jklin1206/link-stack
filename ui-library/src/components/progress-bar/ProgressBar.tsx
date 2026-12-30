'use client';
import { Progress } from '@base-ui/react/progress';
import { Problem } from '../../base/Controls';
import './ProgressBar.css';

export type ProgressBarProps = {
  label: string;
  value: number;
  max?: number;
  /** What shows on the right, such as "42 of 60 rows". Without it, the percent. */
  text?: string;
  /** Why it stopped. The bar stays where it was, so people see what is done. */
  problem?: string | undefined;
};

export function ProgressBar({ label, value, max = 100, text, problem }: ProgressBarProps) {
  const percent = `${max > 0 ? Math.round((value / max) * 100) : 0}%`;
  return (
    <Progress.Root
      className="part-box part-progress"
      data-bad={problem ? '' : undefined}
      value={value}
      max={max}
      getAriaValueText={() => text ?? percent}
    >
      <Progress.Label>{label}</Progress.Label>
      <span className="part-amount" aria-hidden="true">
        {text ?? percent}
      </span>
      <Progress.Track className="part-track">
        <Progress.Indicator className="part-fill" />
      </Progress.Track>
      {problem && <Problem>{problem}</Problem>}
    </Progress.Root>
  );
}
