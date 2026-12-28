'use client';
import type { ReactNode } from 'react';
import { AgentStatus, type AgentStatusProps } from './AgentStatus';
import { AppFrame, type AppFrameProps } from './AppFrame';
import { JobList, type JobListProps } from './JobList';
import { TopBar } from './TopBar';
import './JobsScreen.css';

export type JobsScreenProps = {
  menu: AppFrameProps['menu'];
  title?: string;
  /** The agents and what each does now. */
  agents: AgentStatusProps[];
  jobs: JobListProps['jobs'];
  onOpen: JobListProps['onOpen'];
  /** One main button, such as "New job". */
  children?: ReactNode;
};

export function JobsScreen({
  menu,
  title = 'Agents',
  agents,
  jobs,
  onOpen,
  children,
}: JobsScreenProps) {
  return (
    <AppFrame menu={menu}>
      <TopBar title={title}>{children}</TopBar>
      <div className="part-agents">
        {agents.map((agent) => (
          <AgentStatus key={agent.name} {...agent} />
        ))}
      </div>
      <JobList jobs={jobs} onOpen={onOpen} />
    </AppFrame>
  );
}
