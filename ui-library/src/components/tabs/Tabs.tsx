'use client';
import { Tabs as Base } from '@base-ui/react/tabs';
import { startTransition, useOptimistic, type MouseEvent, type ReactNode } from 'react';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import '../../base/keyboard';
import '../../base/base.css';
import './Tabs.css';

export type TabsProps = {
  /** What the tabs divide, for screen readers. */
  label: string;
  /** With `href` a tab is a real link, so people can open it in a new tab. */
  tabs: { id: string; label: string; count?: number; content?: ReactNode; href?: string }[];
  value: string;
  /** The line moves on the press. Return a promise when the new value comes later. */
  onChange: (id: string) => void | Promise<void>;
};

const opensElsewhere = (event: MouseEvent) => event.metaKey || event.ctrlKey || event.shiftKey;

export function Tabs({ label, tabs, value, onChange }: TabsProps) {
  const [shown, show] = useOptimistic(value);
  return (
    <Base.Root
      className="part-box part-tabs"
      value={shown}
      onValueChange={(next: string) =>
        startTransition(async () => {
          show(next);
          await onChange(next);
        })
      }
    >
      <EdgeStrip ownKeys className="part-tab-strip">
        <Base.List className="part-tab-list" aria-label={label} activateOnFocus>
          {tabs.map((tab) => (
            <Base.Tab
              key={tab.id}
              value={tab.id}
              className="part-tab"
              // Only a move from tab to tab opens one. A focus that the app gives back does not.
              onFocus={(event) => {
                if (!event.currentTarget.parentElement!.contains(event.relatedTarget)) {
                  event.preventBaseUIHandler();
                }
              }}
              {...(tab.href !== undefined && {
                nativeButton: false,
                render: ({ children, ...props }) => (
                  <a {...props} href={tab.href}>
                    {children}
                  </a>
                ),
                // A press that opens a new tab of the browser leaves the focus, and so the choice.
                onPointerDown: (event) => {
                  if (opensElsewhere(event)) event.preventDefault();
                },
                onClick: (event) => {
                  if (opensElsewhere(event)) event.preventBaseUIHandler();
                  else event.preventDefault();
                },
              })}
            >
              {tab.label}
              {tab.count !== undefined && <span>{tab.count}</span>}
            </Base.Tab>
          ))}
          <Base.Indicator className="part-line" />
        </Base.List>
      </EdgeStrip>
      {tabs.map(
        (tab) =>
          tab.content !== undefined && (
            <Base.Panel key={tab.id} value={tab.id} className="part-tab-panel">
              {tab.content}
            </Base.Panel>
          ),
      )}
    </Base.Root>
  );
}
