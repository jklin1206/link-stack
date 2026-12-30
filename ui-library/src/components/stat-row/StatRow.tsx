'use client';
import { Stat, type StatProps } from '../stat/Stat';
import './StatRow.css';

export type StatRowProps = {
  /** Two to four. */
  stats: StatProps[];
  /** Each number in its own box. Without it, they are one strip with dividers. */
  apart?: boolean;
};

export function StatRow({ stats, apart }: StatRowProps) {
  return (
    <div
      className={`part-box part-stat-row${apart ? '' : ' part-stat-joined'}`}
      data-count={stats.length}
    >
      {stats.map((stat) => (
        <Stat key={stat.label} {...stat} />
      ))}
    </div>
  );
}
