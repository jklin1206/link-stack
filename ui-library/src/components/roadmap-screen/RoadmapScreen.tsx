'use client';
import { useState } from 'react';
import { Button, Icon, type Tone } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/base.css';
import '../idea-list/IdeaCard.css';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Skeleton } from '../skeleton/Skeleton';
import { VoteButton } from '../vote-button/VoteButton';
import './RoadmapScreen.css';

export type RoadmapItem = {
  id: string;
  title: string;
  votes: number;
  voted?: boolean | undefined;
  category?: string | undefined;
  /** When, in words, such as "Expected in March" or "Shipped Dec 4". */
  expected?: string | undefined;
  comments?: number | undefined;
};

export type RoadmapColumn = {
  id: string;
  label: string;
  tone?: Tone | undefined;
  /** What the column means, in a few words. */
  line?: string | undefined;
  items: RoadmapItem[];
};

export type RoadmapScreenProps = {
  title?: string | undefined;
  line?: string | undefined;
  /** Two to four. */
  columns: RoadmapColumn[];
  onOpen: (id: string) => void;
  onVote: (id: string, voted: boolean) => void | Promise<void>;
  voteReason?: string | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
  /** How many show in a column before "Show all". */
  most?: number | undefined;
};

export function RoadmapScreen({
  title = 'Roadmap',
  line,
  columns,
  onOpen,
  onVote,
  voteReason,
  loading,
  problem,
  onRetry,
  most = 8,
}: RoadmapScreenProps) {
  const [picked, setPicked] = useState<string>();
  const [open, setOpen] = useState<string[]>([]);
  // On a narrow screen one column shows. It starts with what is being made.
  const shown = picked ?? (columns[1] ?? columns[0])?.id ?? '';
  const isEmpty = columns.every((column) => !column.items.length);

  return (
    <div className="part-box part-roadmap">
      <header>
        <h1>{title}</h1>
        {line && <p>{line}</p>}
      </header>
      {problem !== undefined ? (
        <div role="alert" className="part-panel">
          <EmptyState icon="warning" title={problem}>
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
          </EmptyState>
        </div>
      ) : (
        <>
          {columns.length > 1 && (
            <div className="part-roadmap-pick">
              <SegmentedControl
                label="Stage"
                value={shown}
                onChange={setPicked}
                options={columns.map((column) => ({
                  value: column.id,
                  label: loading ? column.label : `${column.label} ${column.items.length}`,
                }))}
              />
            </div>
          )}
          <div className="part-roadmap-columns" data-count={columns.length}>
            {columns.map((column) => {
              const all = open.includes(column.id);
              const items = all ? column.items : column.items.slice(0, most);
              return (
                <section
                  key={column.id}
                  aria-label={column.label}
                  data-shown={column.id === shown ? '' : undefined}
                >
                  <header>
                    <h2 className="part-idea-status" data-tone={column.tone ?? 'plain'}>
                      {column.label}
                    </h2>
                    {!loading && <span>{format.count(column.items.length)}</span>}
                    {column.line && <p>{column.line}</p>}
                  </header>
                  {loading && isEmpty ? (
                    <div className="part-panel part-roadmap-wait">
                      <Skeleton count={4} label={`Loading ${column.label}`} />
                    </div>
                  ) : !column.items.length ? (
                    <p className="part-roadmap-none">Nothing here yet.</p>
                  ) : (
                    <ul>
                      {items.map((item) => (
                        <li key={item.id} className="part-panel">
                          <h3>
                            <button type="button" onClick={() => onOpen(item.id)}>
                              {item.title}
                            </button>
                          </h3>
                          <div>
                            <VoteButton
                              layout="row"
                              count={item.votes}
                              voted={item.voted ?? false}
                              label={item.title}
                              reason={voteReason}
                              onVote={(voted) => onVote(item.id, voted)}
                            />
                            {item.comments !== undefined && (
                              <span className="part-roadmap-comments">
                                <Icon name="chat" />
                                {format.count(item.comments)}
                                <span className="part-hidden">comments</span>
                              </span>
                            )}
                            <span className="part-roadmap-when">
                              {item.expected ?? item.category}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {column.items.length > items.length && (
                    <Button quiet onClick={() => setOpen([...open, column.id])}>
                      Show all {format.count(column.items.length)}
                    </Button>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
