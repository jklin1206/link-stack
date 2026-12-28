'use client';
import './base.css';
import './Thinking.css';

export type ThinkingProps = {
  /** What it does now, such as "Comparing 3 quotes". Change it as the work goes on. */
  children?: string;
};

export function Thinking({ children = 'Thinking' }: ThinkingProps) {
  return (
    <span className="part-box part-thinking" role="status">
      <i />
      <span key={children}>{children}</span>
    </span>
  );
}
