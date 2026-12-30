'use client';
import { useState, type ReactNode } from 'react';
import { AgentPanel, type AgentPanelProps } from '../agent-panel/AgentPanel';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { RecordHeader, type RecordHeaderProps } from '../record-header/RecordHeader';
import { Skeleton } from '../skeleton/Skeleton';
import { Swap, type SwapProps } from '../swap/Swap';
import { Tabs } from '../tabs/Tabs';
import './RecordScreen.css';

export type RecordScreenProps = {
  menu: AppFrameProps['menu'];
  /** The id of the record. A new one swaps in as one step, and each keeps its scroll spot. */
  place?: string;
  /** Which way the person went, such as `back` for the record they came from. */
  direction?: SwapProps['direction'];
  header: RecordHeaderProps;
  /** The work, from what matters most down. With `tabs` it stands above them. */
  children?: ReactNode;
  /** The agent, on the right. Leave it out when it has no part in this. */
  agent?: AgentPanelProps;
  /** Parts of the record, such as Activity and Tasks. */
  tabs?: { id: string; label: string; count?: number; content: ReactNode }[];
  tab?: string;
  onTab?: (id: string) => void;
  /** Facts, people and what belongs to it. Beside the work, or under it on a small screen. */
  details?: ReactNode;
  /** While it is true, the record before stays on screen. */
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
};

export function RecordScreen({
  menu,
  place = '',
  direction,
  header,
  children,
  agent,
  tabs,
  tab,
  onTab,
  details,
  loading,
  problem,
  onRetry,
}: RecordScreenProps) {
  const [own, setOwn] = useState(tabs?.[0]?.id ?? '');
  const work = (
    <>
      {children}
      {tabs && (
        <Tabs
          label="Parts of the record"
          tabs={tabs}
          value={tab ?? own}
          onChange={(id) => {
            setOwn(id);
            onTab?.(id);
          }}
        />
      )}
    </>
  );
  return (
    <AppFrame menu={menu} aside={agent && <AgentPanel {...agent} />}>
      <Swap place={place} ready={!loading} direction={direction} label="Loading the record">
        {loading ? (
          <>
            <Skeleton shape="rows" count={1} label="Loading the record" />
            <Skeleton count={6} />
          </>
        ) : problem ? (
          <EmptyState icon="warning" title="The record did not load" line={problem}>
            {onRetry && (
              <Button quiet icon="retry" onClick={onRetry}>
                Try again
              </Button>
            )}
          </EmptyState>
        ) : (
          <>
            <RecordHeader {...header} />
            {details ? (
              <div className="part-record">
                <div>
                  <div className="part-record-work">{work}</div>
                  <aside className="part-record-details" aria-label="Details">
                    {details}
                  </aside>
                </div>
              </div>
            ) : (
              work
            )}
          </>
        )}
      </Swap>
    </AppFrame>
  );
}
