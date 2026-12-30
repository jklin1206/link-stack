'use client';
import '../../base/base.css';
import './Spinner.css';

export type SpinnerProps = {
  /** What is going on, such as "Loading the order". */
  label: string;
  /** Hides the words from sight, inside a small space. */
  hideLabel?: boolean;
};

export function Spinner({ label, hideLabel }: SpinnerProps) {
  return (
    <span className="part-box part-spinner" role="status">
      <i />
      <span className={hideLabel ? 'part-hidden' : undefined}>{label}</span>
    </span>
  );
}
