'use client';
import { Icon } from '../../base/Controls';
import { Sparkline } from '../sparkline/Sparkline';
import { FigureLink, type FigureLinkProps } from '../../base/Value';
import './Stat.css';

export type StatProps = FigureLinkProps & {
  label: string;
  /** A formatted number. */
  value: string;
  /** How it moved, such as `{ text: '12%', up: true, good: true }`. */
  change?: { text: string; up: boolean; good: boolean };
  /** What the change is compared with, such as "than last month". */
  compare?: string;
  /** A quiet line under the number, such as "14 invoices". */
  line?: string;
  /** A small chart of the number over time, with what it says in words. */
  trend?: { label: string; values: number[] };
  /**
   * The time the number is for, such as "Today". Give it when the number does not follow
   * the period chooser of the page.
   */
  period?: string;
};

export function Stat({
  label,
  value,
  change,
  compare,
  line,
  trend,
  period,
  href,
  onOpen,
}: StatProps) {
  return (
    <div className="part-panel part-stat">
      <p>
        {label}
        {period && <em> · {period}</em>}
      </p>
      <strong>
        <FigureLink {...{ href, onOpen }} name={`${label}: ${value}`}>
          {value}
        </FigureLink>
      </strong>
      {trend && <Sparkline {...trend} />}
      {change && (
        <span data-good={change.good ? '' : undefined}>
          <Icon name="up" />
          <span className="part-hidden">{change.up ? 'Up' : 'Down'}</span>
          <span data-down={change.up ? undefined : ''}>{change.text}</span>
          {compare && <em>{compare}</em>}
        </span>
      )}
      {line && <p className="part-stat-line">{line}</p>}
    </div>
  );
}
