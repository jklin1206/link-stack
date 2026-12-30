'use client';
import '../../base/base.css';
import './Key.css';

export type KeyProps = {
  /** Such as ["⌘", "K"]. */
  keys: string[];
};

export function Key({ keys }: KeyProps) {
  return (
    <span className="part-box part-keys">
      {keys.map((key) => (
        <kbd key={key}>{key}</kbd>
      ))}
    </span>
  );
}
