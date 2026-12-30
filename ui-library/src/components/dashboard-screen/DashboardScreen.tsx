'use client';
import type { ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { StatRow, type StatRowProps } from '../stat-row/StatRow';
import { TopBar } from '../top-bar/TopBar';
import './DashboardScreen.css';

export type DashboardScreenProps = {
  menu: AppFrameProps['menu'];
  title: string;
  /** What the person must do first, such as a `NextStep`. */
  first?: ReactNode;
  stats: StatRowProps['stats'];
  /** Charts, two beside each other where there is room. */
  charts: ReactNode[];
  /** Below the charts, at full width, such as a `Table`. */
  children?: ReactNode;
  /** The period, or one button. */
  actions?: ReactNode;
};

export function DashboardScreen({
  menu,
  title,
  first,
  stats,
  charts,
  children,
  actions,
}: DashboardScreenProps) {
  return (
    <AppFrame menu={menu}>
      <TopBar title={title}>{actions}</TopBar>
      {first}
      <StatRow stats={stats} />
      <div className="part-charts">
        {charts.map((chart, at) => (
          <div key={at}>{chart}</div>
        ))}
      </div>
      {children}
    </AppFrame>
  );
}
