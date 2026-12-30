'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { FilterBar, type FilterBarProps } from '../filter-bar/FilterBar';
import { format } from '../format/format';
import { Notice } from '../notice/Notice';
import { Queue, type QueueProps } from '../queue/Queue';
import { Tabs } from '../tabs/Tabs';
import { TopBar } from '../top-bar/TopBar';
import { useSettled } from '../../base/useSettled';
import './QueueScreen.css';

export type QueueScreenProps = {
  menu: AppFrameProps['menu'];
  title: string;
  /** Each tab has its own groups. The first is what waits for the person. */
  tabs: { id: string; label: string; count?: number; groups: QueueProps['groups'] }[];
  filters?: FilterBarProps;
  onAction: QueueProps['onAction'];
  /** Opens the item on its own page. */
  onOpen: (id: string) => void;
  empty?: string;
  /** What the button in a row does, to whom and how many. It shows before the press. */
  effect?: string;
  loading?: boolean;
  problem?: QueueProps['problem'];
  /** One main button at most. */
  children?: ReactNode;
};

export function QueueScreen({
  menu,
  title,
  tabs,
  filters,
  onAction,
  onOpen,
  empty,
  effect,
  loading,
  problem,
  children,
}: QueueScreenProps) {
  const [chosen, setChosen] = useState(tabs[0]?.id ?? '');
  const tab = tabs.find((each) => each.id === chosen) ?? tabs[0];
  const groups = tab?.groups ?? [];
  const settled = useSettled(
    groups.map((group) => group.items.map((item) => item.id).join()).join(';'),
  );

  // The first group of the first tab waits for the person. What left it was decided here.
  const waiting = tabs[0]?.groups[0]?.items ?? [];
  const [acted, setActed] = useState<string[]>([]);
  const decided = acted.filter((id) => !waiting.some((each) => each.id === id));
  const isFiltered =
    !!filters?.search?.value || Object.values(filters?.values ?? {}).some((each) => each.length);
  const everything = tabs.flatMap((each) => each.groups.flatMap((group) => group.items));
  const done = decided.flatMap((id) => everything.find((each) => each.id === id) ?? []);
  const last = done.at(-1);
  const isOver = tab === tabs[0] && !isFiltered && !loading && !waiting.length && !!decided.length;

  // With the keyboard, a decision goes on to the next one that waits.
  const root = useRef<HTMLDivElement>(null);
  const next = useRef<{ from: string; to: string }>(undefined);
  useLayoutEffect(() => {
    const move = next.current;
    if (!move || waiting.some((each) => each.id === move.from)) return;
    next.current = undefined;
    root.current
      ?.querySelector<HTMLElement>(`[data-row="${CSS.escape(`item ${move.to}`)}"] button.part-name`)
      ?.focus();
  });
  const act = (id: string) => {
    const at = waiting.findIndex((each) => each.id === id);
    const to = at >= 0 ? (waiting[at + 1] ?? waiting[at - 1]) : undefined;
    next.current =
      to && document.documentElement.hasAttribute('data-part-keyboard')
        ? { from: id, to: to.id }
        : undefined;
    setActed((old) => [...old.filter((each) => each !== id), ...(at >= 0 ? [id] : [])]);
    return onAction(id);
  };
  return (
    <AppFrame menu={menu}>
      <TopBar title={title}>{children}</TopBar>
      {(tabs.length > 1 || filters) && (
        <div className="part-queue-bar">
          <div>
            {tabs.length > 1 && (
              <Tabs
                label={title}
                value={tab?.id ?? ''}
                onChange={setChosen}
                tabs={tabs.map(({ id, label, count }) => ({
                  id,
                  label,
                  ...(count !== undefined && { count }),
                }))}
              />
            )}
            {filters && <FilterBar {...filters} />}
          </div>
        </div>
      )}
      {effect && !!waiting.length && tab === tabs[0] && (
        <p className="part-queue-effect">{effect}</p>
      )}
      {isOver && (
        <Notice
          tone="ok"
          title={`All done. ${format.count(decided.length)} decided here.`}
          {...(last?.action?.quiet && {
            action: { label: `${last.action.label} the last one`, onPress: () => act(last.id) },
          })}
        />
      )}
      <div ref={root} className="part-queue-rows" {...settled}>
        <Queue
          key={tab?.id}
          label={title}
          groups={groups}
          onAction={act}
          onOpen={onOpen}
          {...(empty && { empty })}
          {...(loading && { loading })}
          {...(problem && { problem })}
        />
      </div>
    </AppFrame>
  );
}
