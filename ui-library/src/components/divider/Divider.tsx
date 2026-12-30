'use client';
import '../../base/base.css';
import './Divider.css';

export type DividerProps = {
  /** A word in the middle, such as "or" or "Today". */
  children?: string;
};

export function Divider({ children }: DividerProps) {
  return (
    <div className="part-box part-divider" role="separator">
      {children}
    </div>
  );
}
