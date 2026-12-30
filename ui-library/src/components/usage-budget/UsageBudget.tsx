'use client';
import { useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { format } from '../format/format';
import { Skeleton } from '../skeleton/Skeleton';
import { useTasks } from '../../base/useTasks';
import '../../base/base.css';
import './UsageBudget.css';

export type UsageBudgetProps = {
  /** Spent in this period. */
  spent: number;
  /** `null` when there is no limit. */
  limit: number | null;
  currency?: string;
  /** The first and the last day of the period, such as "2027-01-01" and "2027-01-31". */
  from: string;
  to: string;
  /** Today. Only tests and server drawing need it. */
  now?: Date | string | number;
  /** What the period will cost. Without it, the pace so far goes on. */
  forecast?: number;
  /** What the app does at the limit, such as "New runs do not start until the 1st." */
  atLimit: string;
  /** The share of the limit where it warns. */
  warnAt?: number;
  /** Who or what spent it, the largest first. */
  parts?: { name: string; amount: number }[];
  /** Saves a new limit. `null` takes the limit away. */
  onLimit?: ((limit: number | null) => void | Promise<void>) | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
};

const day = 86_400_000;
const noon = (date: string) => new Date(`${date}T12:00:00`).getTime();

export function UsageBudget({
  spent,
  limit,
  currency = 'USD',
  from,
  to,
  now,
  forecast,
  atLimit,
  warnAt = 0.8,
  parts = [],
  onLimit,
  loading,
  problem,
  onRetry,
}: UsageBudgetProps) {
  const [draft, setDraft] = useState<string>();
  const [today] = useState(() => now ?? Date.now());
  const { isBusy, failure, run } = useTasks({ forgets: true });
  // Spent, the limit and the shares of it are read together, so all have cents or none has.
  const money = format.alike([spent, limit, ...parts.map((part) => part.amount)], {
    style: 'currency',
    currency,
  });

  if (loading || problem) {
    return (
      <div className="part-box part-budget">
        {problem ? (
          <>
            <Problem>{problem}</Problem>
            {onRetry && (
              <div>
                <Button quiet icon="retry" onClick={onRetry}>
                  Try again
                </Button>
              </div>
            )}
          </>
        ) : (
          <Skeleton count={3} label="Loading the usage" />
        )}
      </div>
    );
  }

  const days = Math.round((noon(to) - noon(from)) / day) + 1;
  const passed = Math.min(
    days,
    Math.max(1, Math.round((new Date(today).getTime() - noon(from)) / day) + 1),
  );
  const expected = Math.max(spent, forecast ?? (spent / passed) * days);
  const isBlocked = limit !== null && spent >= limit;
  const runsOut = limit !== null && !isBlocked && expected > limit;
  const level = isBlocked
    ? 'blocked'
    : runsOut || (limit !== null && spent >= limit * warnAt)
      ? 'warning'
      : 'fine';
  const full = Math.max(limit ?? 0, expected, 0.01);
  const share = (value: number) => `${Math.min(100, (value / full) * 100)}%`;
  // The day the money ends, at the pace of the forecast.
  const perDay = passed < days ? (expected - spent) / (days - passed) : 0;
  const ends =
    runsOut && perDay > 0
      ? new Date(new Date(today).getTime() + Math.ceil((limit - spent) / perDay) * day)
      : undefined;
  const largest = Math.max(...parts.map((part) => part.amount), 0.01);

  const save = () => {
    const text = draft!.trim().replaceAll(',', '').replace(/^\$/, '');
    const next = text === '' ? null : Number(text);
    if (next !== null && !(next > 0)) return;
    void run(
      'limit',
      () => onLimit!(next),
      () => setDraft(undefined),
    );
  };
  const wrong =
    draft !== undefined && draft.trim() && !(Number(draft.replace(/[,$]/g, '')) > 0)
      ? 'Give an amount above zero, or leave it empty for no limit.'
      : undefined;

  return (
    <div className="part-box part-budget" data-level={level}>
      <div className="part-sum">
        <p>
          <strong>{money(spent)}</strong>
          <span>{limit === null ? 'spent, with no limit' : `of ${money(limit)}`}</span>
        </p>
        {onLimit && draft === undefined && (
          <Button quiet onClick={() => setDraft(limit === null ? '' : String(limit))}>
            {limit === null ? 'Set a limit' : 'Change limit'}
          </Button>
        )}
      </div>
      {draft !== undefined && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label>
            Monthly limit
            <input
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just pressed Change limit.
              autoFocus
              inputMode="decimal"
              value={draft}
              placeholder="No limit"
              aria-invalid={wrong ? true : undefined}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.stopPropagation();
                setDraft(undefined);
              }}
            />
          </label>
          <Button quiet onClick={() => setDraft(undefined)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!!wrong} busy={isBusy('limit')}>
            Save
          </Button>
          {(wrong ?? failure('limit')) && <Problem>{wrong ?? failure('limit')}</Problem>}
        </form>
      )}
      <div
        className="part-track"
        role="meter"
        aria-label="Spent in this period"
        aria-valuemin={0}
        aria-valuemax={limit ?? full}
        aria-valuenow={Math.min(spent, limit ?? full)}
        aria-valuetext={`${money(spent)}${limit === null ? '' : ` of ${money(limit)}`}, about ${format.money(Math.round(expected), currency)} expected`}
      >
        <div className="part-ahead" style={{ width: share(expected) }} />
        <div style={{ width: share(spent) }} />
        {limit !== null && expected > limit && <i style={{ left: share(limit) }} />}
      </div>
      <p className="part-said">
        {level !== 'fine' && <Icon name={level === 'blocked' ? 'lock' : 'warning'} />}
        <span>
          {isBlocked ? (
            <b>The limit is reached.</b>
          ) : passed >= days ? (
            `The period ends today.`
          ) : (
            <>
              At this pace, about {format.money(Math.round(expected), currency)} by{' '}
              {format.date(noon(to), today)}
              {ends ? (
                <>
                  . <b>The limit is reached around {format.date(ends, today)}.</b>
                </>
              ) : (
                '.'
              )}
            </>
          )}{' '}
          {limit !== null && atLimit}
        </span>
      </p>
      {parts.length > 0 && (
        <ul>
          {parts.map((part) => (
            <li key={part.name}>
              <span>{part.name}</span>
              <span aria-hidden="true">
                <i style={{ width: `${(part.amount / largest) * 100}%` }} />
              </span>
              <span>{money(part.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
