'use client';
import { useState } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { format } from '../format/format';
import { NumberField } from '../number-field/NumberField';
import { RadioGroup } from '../radio-group/RadioGroup';
import { useTasks } from '../../base/useTasks';
import './ChangePlan.css';

export type PlanChoice = { plan: string; seats: number };

export type ChangePlanProps = {
  plans: { id: string; name: string; line: string }[];
  current: PlanChoice;
  /** What a choice costs and changes. The app counts it, so it matches the bill. */
  quote: (choice: PlanChoice) => {
    /** Charged right away. 0 for a change that waits. */
    today: number;
    /** When the new plan starts, such as "today" or "Feb 1". */
    starts: string;
    next: { amount: number; date: string };
    /** What the person gets or loses. */
    changes: { text: string; lost?: boolean }[];
  };
  /** At least this many seats, such as the people who have one now. */
  leastSeats?: number;
  currency?: string;
  onConfirm: (choice: PlanChoice) => void | Promise<void>;
  onClose?: () => void;
};

export function ChangePlan({
  plans,
  current,
  quote,
  leastSeats = 1,
  currency = 'USD',
  onConfirm,
  onClose,
}: ChangePlanProps) {
  const [plan, setPlan] = useState(current.plan);
  const [seats, setSeats] = useState<number | null>(current.seats);
  const [done, setDone] = useState<PlanChoice>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const choice = { plan, seats: seats ?? current.seats };
  const isSame = choice.plan === current.plan && choice.seats === current.seats;
  const money = (amount: number) => format.number(amount, { style: 'currency', currency });
  const name = plans.find((each) => each.id === choice.plan)?.name ?? choice.plan;
  const cost = quote(done ?? choice);
  const tooFew = (seats ?? 0) < leastSeats;

  if (done) {
    return (
      <div className="part-panel part-change part-change-done" role="status">
        <span className="part-change-tick">
          <Icon name="check" />
        </span>
        <h2>
          {name} with {format.plural(done.seats, { one: '# seat', other: '# seats' })}
        </h2>
        <p>
          Starts {cost.starts}. The next bill is {money(cost.next.amount)} on {cost.next.date}.
        </p>
        {onClose && <Button onClick={onClose}>Done</Button>}
      </div>
    );
  }

  return (
    <form
      className="part-panel part-change"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isSame || tooFew) return;
        void run(
          'change',
          () => onConfirm(choice),
          () => setDone(choice),
        );
      }}
    >
      <h2>Change your plan</h2>
      <RadioGroup
        label="Plan"
        cards
        value={plan}
        onChange={setPlan}
        options={plans.map((each) => ({ value: each.id, label: each.name, line: each.line }))}
      />
      <NumberField
        label="Seats"
        min={1}
        value={seats}
        onChange={setSeats}
        problem={
          tooFew
            ? `${leastSeats} people have a seat now. Remove people first, or keep ${leastSeats}.`
            : undefined
        }
      />
      <section className="part-change-sum" aria-label="What happens" aria-live="polite">
        {isSame ? (
          <p>Choose another plan or number of seats to see what it costs.</p>
        ) : (
          <>
            <dl>
              <div className="part-change-today">
                <dt>Charged today</dt>
                <dd>{money(cost.today)}</dd>
              </div>
              <div>
                <dt>Starts</dt>
                <dd>{cost.starts}</dd>
              </div>
              <div>
                <dt>Next bill, {cost.next.date}</dt>
                <dd>{money(cost.next.amount)}</dd>
              </div>
            </dl>
            <ul>
              {cost.changes.map((change) => (
                <li key={change.text} data-lost={change.lost || undefined}>
                  <Icon name={change.lost ? 'minus' : 'add'} />
                  <span className="part-hidden">{change.lost ? 'You lose' : 'You get'}</span>
                  {change.text}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <div className="part-change-foot">
        <Status problem={failure('change')}>{null}</Status>
        {onClose && (
          <Button quiet disabled={isBusy('change')} onClick={onClose}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          busy={isBusy('change')}
          reason={isSame ? 'Nothing changes yet' : undefined}
        >
          {isSame || cost.today === 0 ? 'Confirm change' : `Pay ${money(cost.today)} and change`}
        </Button>
      </div>
    </form>
  );
}
