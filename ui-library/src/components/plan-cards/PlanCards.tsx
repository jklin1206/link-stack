'use client';
import { useState } from 'react';
import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import { Button, Icon, Tag } from '../../base/Controls';
import { format } from '../format/format';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import './PlanCards.css';

export type Period = 'month' | 'year';

export type Plan = {
  id: string;
  name: string;
  /** With the time it covers, such as "$40 a month for each person". Or give `amount`. */
  price?: string;
  /** The price of one month, paid monthly and paid yearly. */
  amount?: { month: number; year: number };
  /** What the price is for, such as "per person each month". */
  per?: string;
  /** Who it is for. */
  line: string;
  /** What it adds to the plan before it. */
  points: string[];
  /** What happens after the press: the amount, and from when. Without it, the plan cannot be chosen now. */
  change?: string;
};

export type PlanCardsProps = {
  /** Two to four, from small to large. */
  plans: Plan[];
  /** The plan they are on. Leave it out for someone without one. */
  current?: string | undefined;
  /** Money moves here, so the person confirms it first. */
  onChoose?: (id: string, period: Period) => void | Promise<void>;
  /** For a public page: no confirm, the press goes on to sign up. */
  pick?: { label: (plan: Plan) => string; onPick: (id: string, period: Period) => void };
  /** The plan most people take. */
  recommended?: string | undefined;
  currency?: string;
  /** Set both to keep the monthly or yearly choice in the app. */
  period?: Period;
  onPeriodChange?: (period: Period) => void;
};

/** The price, split into the figure and what it is for. */
const priceOf = (plan: Plan, period: Period, currency: string) => {
  if (plan.amount) {
    return {
      figure: format.number(plan.amount[period], {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
      }),
      per: plan.per ?? 'each month',
    };
  }
  const [figure = '', ...per] = (plan.price ?? '').split(' ');
  return { figure, per: per.join(' ') };
};

export function PlanCards({
  plans,
  current,
  onChoose,
  pick,
  recommended,
  currency = 'USD',
  period: given,
  onPeriodChange,
}: PlanCardsProps) {
  const [own, setOwn] = useState<Period>('year');
  const period = given ?? own;
  const saving = Math.round(
    Math.max(
      0,
      ...plans.map(({ amount }) => (amount?.month ? 1 - amount.year / amount.month : 0)),
    ) * 100,
  );
  const hasPeriods = plans.some(({ amount }) => amount && amount.month !== amount.year);

  return (
    <div className="part-box part-pricing">
      {hasPeriods && (
        <div className="part-period">
          <SegmentedControl
            label="How often you pay"
            value={period}
            onChange={(next) => {
              setOwn(next as Period);
              onPeriodChange?.(next as Period);
            }}
            options={[
              { value: 'month', label: 'Monthly' },
              { value: 'year', label: 'Yearly' },
            ]}
          />
          {saving > 0 && <Tag tone="ok">Save {saving}% yearly</Tag>}
        </div>
      )}
      <ul className="part-plans" aria-label="Plans">
        {plans.map((plan) => {
          const { figure, per } = priceOf(plan, period, currency);
          const isCurrent = plan.id === current;
          return (
            <li key={plan.id} className="part-panel" aria-current={isCurrent || undefined}>
              <div className="part-plan-name">
                <h3>{plan.name}</h3>
                {isCurrent ? (
                  <Tag tone="ok">Your plan</Tag>
                ) : (
                  plan.id === recommended && <Tag tone="busy">Most chosen</Tag>
                )}
              </div>
              <p className="part-price">
                <strong>{figure}</strong> <span>{per}</span>
                {plan.amount && plan.amount.year !== plan.amount.month && (
                  <small>{period === 'year' ? 'Paid yearly' : 'Paid monthly'}</small>
                )}
              </p>
              <p className="part-plan-line">{plan.line}</p>
              <div className="part-plan-act">
                {isCurrent ? (
                  <span className="part-now">Current plan</span>
                ) : pick ? (
                  <Button
                    quiet={plan.id !== recommended}
                    onClick={() => pick.onPick(plan.id, period)}
                  >
                    {pick.label(plan)}
                  </Button>
                ) : plan.change ? (
                  <ConfirmDialog
                    title={`Change to ${plan.name}?`}
                    line={plan.change}
                    action={`Change to ${plan.name}`}
                    onConfirm={() => onChoose?.(plan.id, period)}
                    trigger={<Button quiet={plan.id !== recommended}>Choose {plan.name}</Button>}
                  />
                ) : (
                  <span className="part-now">Not open to you now</span>
                )}
              </div>
              <ul>
                {plan.points.map((point) => (
                  <li key={point}>
                    <Icon name="check" />
                    {point}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { priceOf };
