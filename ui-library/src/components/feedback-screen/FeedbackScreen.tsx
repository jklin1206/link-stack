'use client';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/base.css';
import { IdeaList, type Idea, type IdeaStatus } from '../idea-list/IdeaCard';
import { IdeaForm, type IdeaDraft, type IdeaFormProps } from '../idea-form/IdeaForm';
import { SearchField } from '../search-field/SearchField';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Select } from '../select/Select';
import { Tabs } from '../tabs/Tabs';
import './FeedbackScreen.css';

export type FeedbackSort = 'top' | 'new' | 'discussed';
export type FeedbackView = {
  /** A status id, or "all". */
  status: string;
  /** A category, or "all". */
  category: string;
  sort: FeedbackSort;
  search: string;
};
export const firstView: FeedbackView = { status: 'all', category: 'all', sort: 'top', search: '' };

export type FeedbackScreenProps = {
  title?: string | undefined;
  /** One sentence under the title. */
  line?: string | undefined;
  ideas: Idea[];
  /** The tabs, in order, after "All". At most five. */
  statuses?: IdeaStatus[] | undefined;
  categories?: string[] | undefined;
  onOpen: (id: string) => void;
  onVote: (id: string, voted: boolean) => void | Promise<void>;
  voteReason?: IdeaFormProps['voteReason'];
  /** Leave it out when people here only read. */
  onPost?: ((draft: IdeaDraft) => void | Promise<void>) | undefined;
  postReason?: string | undefined;
  similar?: IdeaFormProps['similar'];
  selected?: string | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
  /** Set both to keep the filters in the address of the page. */
  view?: FeedbackView | undefined;
  onViewChange?: ((view: FeedbackView) => void) | undefined;
  /** The app has filtered and sorted `ideas` itself, such as on a server. */
  filtered?: boolean | undefined;
  /** Under the categories, such as what ships next. */
  aside?: ReactNode;
  pageSize?: number | undefined;
};

const sorts = [
  { value: 'top', label: 'Top' },
  { value: 'new', label: 'New' },
  { value: 'discussed', label: 'Discussed' },
];
const order: Record<FeedbackSort, (a: Idea, b: Idea) => number> = {
  top: (a, b) => b.votes - a.votes,
  new: (a, b) => (b.created ?? '').localeCompare(a.created ?? ''),
  discussed: (a, b) => (b.comments ?? 0) - (a.comments ?? 0),
};

export function FeedbackScreen({
  title = 'Feedback',
  line,
  ideas,
  statuses = [],
  categories,
  onOpen,
  onVote,
  voteReason,
  onPost,
  postReason,
  similar,
  selected,
  loading,
  problem,
  onRetry,
  view: given,
  onViewChange,
  filtered,
  aside,
  pageSize = 20,
}: FeedbackScreenProps) {
  const [own, setOwn] = useState(firstView);
  const [pages, setPages] = useState(1);
  const view = given ?? own;
  const change = (to: Partial<FeedbackView>) => {
    setPages(1);
    setOwn({ ...view, ...to });
    onViewChange?.({ ...view, ...to });
  };
  const field = useRef<HTMLInputElement>(null);
  // The order holds while a person votes, so no row jumps from under the pointer.
  const [held, setHeld] = useState<{ key: string; ids: string[] }>({ key: '', ids: [] });

  const words = view.search.trim().toLowerCase();
  const inCategory = ideas.filter(
    (idea) =>
      filtered ||
      ((view.category === 'all' || idea.category === view.category) &&
        `${idea.title} ${idea.text ?? ''}`.toLowerCase().includes(words)),
  );
  const matches = inCategory.filter(
    (idea) => filtered || view.status === 'all' || idea.status?.id === view.status,
  );
  let sorted = matches;
  if (!filtered) {
    const key = [view.status, view.category, view.sort, words].join('|');
    const fresh = [...matches].sort(order[view.sort]);
    const known = new Set(held.ids);
    if (held.key === key && held.ids.length) {
      const byId = new Map(matches.map((idea) => [idea.id, idea]));
      sorted = [
        ...fresh.filter((idea) => !known.has(idea.id)),
        ...held.ids.flatMap((id) => byId.get(id) ?? []),
      ];
    } else sorted = fresh;
    const ids = sorted.map((idea) => idea.id);
    if (held.key !== key || held.ids.join() !== ids.join()) setHeld({ key, ids });
  }
  const noMatch = !loading && problem === undefined && ideas.length > 0 && !sorted.length;
  const shown = sorted.slice(0, pages * pageSize);
  const countOf = (status: string) =>
    filtered ? undefined : inCategory.filter((idea) => idea.status?.id === status).length;
  const inAll = categories?.map((name) => ({
    name,
    count: filtered ? undefined : ideas.filter((idea) => idea.category === name).length,
  }));

  return (
    <div className="part-box part-feedback">
      <header>
        <div>
          <h1>{title}</h1>
          {line && <p>{line}</p>}
        </div>
        {onPost && (
          <Button icon="add" reason={postReason} onClick={() => field.current?.focus()}>
            New idea
          </Button>
        )}
      </header>
      <div className="part-feedback-grid">
        <div className="part-feedback-main">
          {onPost && (
            <IdeaForm
              ref={field}
              onPost={onPost}
              ideas={ideas}
              similar={similar}
              onOpen={onOpen}
              onVote={onVote}
              voteReason={voteReason}
              categories={categories}
              reason={postReason}
              placeholder="What would make this better for you?"
            />
          )}
          {statuses.length > 0 && (
            <Tabs
              label="Status"
              value={view.status}
              onChange={(status) => change({ status })}
              tabs={[
                { id: 'all', label: 'All', ...(!filtered && { count: inCategory.length }) },
                ...statuses.map((status) => {
                  const count = countOf(status.id);
                  return {
                    id: status.id,
                    label: status.label,
                    ...(count !== undefined && { count }),
                  };
                }),
              ]}
            />
          )}
          <div className="part-feedback-tools">
            <SearchField
              placeholder="Search ideas"
              value={view.search}
              onChange={(search) => change({ search })}
              count={sorted.length}
            />
            {categories && (
              <Select
                label="Category"
                hideLabel
                options={[
                  { value: 'all', label: 'All categories' },
                  ...categories.map((each) => ({ value: each, label: each })),
                ]}
                value={view.category}
                onChange={(category) => change({ category })}
              />
            )}
            <SegmentedControl
              label="Sort"
              options={sorts}
              value={view.sort}
              onChange={(sort) => change({ sort: sort as FeedbackSort })}
            />
          </div>
          {noMatch ? (
            <div className="part-panel">
              <EmptyState
                icon="search"
                title="No ideas match"
                line="Try fewer words, or clear the filters."
              >
                <Button quiet onClick={() => change(firstView)}>
                  Clear filters
                </Button>
              </EmptyState>
            </div>
          ) : (
            <IdeaList
              ideas={shown}
              selected={selected}
              onOpen={onOpen}
              onVote={onVote}
              voteReason={voteReason}
              loading={loading}
              problem={problem}
              onRetry={onRetry}
              onMore={sorted.length > shown.length ? () => setPages(pages + 1) : undefined}
            />
          )}
        </div>
        {(inAll || aside) && (
          <aside>
            {inAll && (
              <nav aria-label="Categories">
                <h2>Categories</h2>
                <ul>
                  {[{ name: 'all', count: filtered ? undefined : ideas.length }, ...inAll].map(
                    ({ name, count }) => (
                      <li key={name}>
                        <button
                          type="button"
                          aria-pressed={view.category === name}
                          onClick={() => change({ category: name })}
                        >
                          <span>{name === 'all' ? 'All categories' : name}</span>
                          {count !== undefined && <span>{format.count(count)}</span>}
                        </button>
                      </li>
                    ),
                  )}
                </ul>
              </nav>
            )}
            {aside}
          </aside>
        )}
      </div>
    </div>
  );
}
