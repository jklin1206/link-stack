'use client';
import '../../base/base.css';
import './Thinking.css';

export type ThinkingProps = {
  /** What it does now, such as "Comparing 3 quotes". Change it as the work goes on. */
  children?: string;
  /** Light passes over the words, and they stand without the mark. */
  shine?: boolean;
};

export function Thinking({ children = 'Thinking', shine }: ThinkingProps) {
  return (
    <span className="part-box part-thinking" data-shine={shine ? '' : undefined} role="status">
      {!shine && <i />}
      <span key={children}>{children}</span>
    </span>
  );
}
