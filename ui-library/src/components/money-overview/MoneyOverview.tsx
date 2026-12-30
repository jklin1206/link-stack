'use client';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Tag } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { LineChart } from '../line-chart/LineChart';
import { Skeleton } from '../skeleton/Skeleton';
import { useTasks } from '../../base/useTasks';
import './MoneyOverview.css';

export type MoneyOverviewProps = {
  /** All that customers owe, and how many invoices that is. */
  owed: { amount: number; count: number };
  /**
   * What is owed by age, from not yet due to the oldest. Every group but the first is late.
   * Such as "Not due", "1 – 30 days late", "31 – 60 days late", "Over 60 days".
   */
  ageing: { id: string; label: string; amount: number; count: number }[];
  received: {
    /** The time shown, such as "Last 6 months". */
    period: string;
    /** What it is compared with, such as "the 6 months before". */
    before: string;
    labels: string[];
    now: number[];
    past: number[];
  };
  /** Who has owed longest, the longest first. `days` is how late. */
  debtors: { id: string; name: string; amount: number; days: number; invoices: number }[];
  currency?: string;
  /** A press on a customer. */
  onOpen?: (id: string) => void;
  /** A press on an age group, to list its invoices. */
  onAge?: (id: string) => void;
  onRemind?: (id: string) => void | Promise<void>;
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

const totalOf = (values: number[]) => values.reduce((all, each) => all + each, 0);
const invoices = (count: number) =>
  format.plural(count, { one: '# invoice', other: '# invoices', none: 'No invoices' });

export function MoneyOverview({
  owed,
  ageing,
  received,
  debtors,
  currency = 'USD',
  onOpen,
  onAge,
  onRemind,
  loading,
  problem,
}: MoneyOverviewProps) {
  const { isBusy, failure, run } = useTasks();
  const money = (amount: number) =>
    format.number(amount, { style: 'currency', currency, maximumFractionDigits: 0 });

  if (problem) {
    return (
      <div className="part-panel part-money-note" role="alert">
        {problem.text}
        <Button quiet busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
          Try again
        </Button>
      </div>
    );
  }
  if (loading) return <Skeleton shape="card" count={3} label="Loading the money" />;

  const late = ageing.slice(1);
  const lateAmount = late.reduce((sum, each) => sum + each.amount, 0);
  const lateCount = late.reduce((sum, each) => sum + each.count, 0);
  const [now, past] = [totalOf(received.now), totalOf(received.past)];
  const change = past ? (now - past) / past : undefined;

  return (
    <div className="part-box part-money">
      <div className="part-money-grid">
        <section className="part-money-owed" aria-label="Owed to you">
          <div>
            <h2>Owed to you</h2>
            <p className="part-money-figure">{money(owed.amount)}</p>
            <p>{invoices(owed.count)} open</p>
          </div>
          <div data-late={lateAmount > 0 ? '' : undefined}>
            <h2>Late</h2>
            <p className="part-money-figure">{money(lateAmount)}</p>
            <p>{lateAmount > 0 ? `${invoices(lateCount)} past due` : 'Nothing is past due'}</p>
          </div>
          <div className="part-money-ages">
            <div className="part-money-bar" aria-hidden="true">
              {ageing.map(
                (each, at) =>
                  each.amount > 0 && (
                    <i key={each.id} data-age={Math.min(at, 3)} style={{ flexGrow: each.amount }} />
                  ),
              )}
            </div>
            <ul>
              {ageing.map((each, at) => {
                const inside = (
                  <>
                    <span>
                      <i data-age={Math.min(at, 3)} />
                      {each.label}
                    </span>
                    <strong>{money(each.amount)}</strong>
                    <span>{invoices(each.count)}</span>
                  </>
                );
                return (
                  <li key={each.id}>
                    {onAge ? (
                      <button type="button" onClick={() => onAge(each.id)}>
                        {inside}
                      </button>
                    ) : (
                      <div>{inside}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="part-money-in" aria-label="Money received">
          <header>
            <h2>Received</h2>
            <p className="part-money-total">{money(now)}</p>
            <p>
              {change !== undefined && (
                <span data-good={change >= 0 ? '' : undefined}>
                  <Icon name="up" />
                  {format.percent(Math.abs(change))} {change >= 0 ? 'more' : 'less'}
                </span>
              )}{' '}
              than {received.before}
            </p>
          </header>
          <LineChart
            title={received.period}
            labels={received.labels}
            series={[
              { name: 'Received', values: received.now, color: 'accent' },
              { name: 'Before', values: received.past, color: 'muted' },
            ]}
            format={{ style: 'currency', currency, maximumFractionDigits: 0 }}
            height={220}
          />
        </section>

        <section className="part-money-who" aria-label="Waiting longest">
          <h2>Waiting longest</h2>
          {debtors.length === 0 ? (
            <EmptyState icon="check" title="Nobody is late" />
          ) : (
            <ul>
              {debtors.map((each) => (
                <li key={each.id}>
                  <Avatar name={each.name} />
                  <div>
                    {onOpen ? (
                      <button type="button" onClick={() => onOpen(each.id)}>
                        {each.name}
                      </button>
                    ) : (
                      <strong>{each.name}</strong>
                    )}
                    <span>
                      {invoices(each.invoices)}
                      {failure(each.id) && <em role="alert"> {failure(each.id)}</em>}
                    </span>
                  </div>
                  <Tag tone={each.days > 30 ? 'bad' : 'you'}>
                    {format.plural(each.days, { one: '# day', other: '# days' })}
                  </Tag>
                  <strong>{money(each.amount)}</strong>
                  {onRemind && (
                    <Button
                      quiet
                      icon="bell"
                      aria-label={`Remind ${each.name}`}
                      busy={isBusy(each.id)}
                      onClick={() => run(each.id, () => onRemind(each.id))}
                    >
                      Remind
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
