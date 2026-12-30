'use client';
import '../../base/base.css';
import { colorOf, say } from '../../base/chart';
import './ShareBar.css';

export type ShareBarProps = {
  title: string;
  /** Two to six parts of one whole. */
  parts: { name: string; value: number; color?: 1 | 2 | 3 | 4 | 5 | 6 }[];
  format?: Intl.NumberFormatOptions;
};

export function ShareBar({ title, parts, format }: ShareBarProps) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => `${total ? Math.round((value / total) * 100) : 0}%`;
  return (
    <div className="part-panel part-share">
      <div className="part-head">
        <strong>{title}</strong>
        <span>{say(total, format)}</span>
      </div>
      <div className="part-bar" aria-hidden="true">
        {parts.map(
          (part, at) =>
            part.value > 0 && (
              <span
                key={part.name}
                style={{ flexGrow: part.value, background: colorOf(part, at) }}
                title={`${part.name}: ${share(part.value)}`}
              />
            ),
        )}
      </div>
      <ul>
        {parts.map((part, at) => (
          <li key={part.name}>
            <i style={{ background: colorOf(part, at) }} />
            <span>{part.name}</span>
            <span>{say(part.value, format)}</span>
            <span>{share(part.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
