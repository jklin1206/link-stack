'use client';
import { useState } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { sayDay, type Day } from '../../base/dates';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { Select } from '../select/Select';
import { useTasks } from '../../base/useTasks';
import './CancelPlan.css';

export type CancelPlanProps = {
  /** The name of the plan. */
  plan: string;
  /** The last paid day. Everything works until then. */
  ends: Day;
  /** What stops after that day, in the person's own numbers. */
  lost: string[];
  /** What stays, such as "Your invoices, to read and download". */
  kept?: string[];
  /** Offered beside cancel, never in its way. */
  pause?: { months: number[]; onPause: (months: number) => void | Promise<void> };
  reasons?: string[];
  onCancel: (reason: string | undefined) => void | Promise<void>;
  onKeep: () => void;
};

export function CancelPlan({
  plan,
  ends,
  lost,
  kept,
  pause,
  reasons = ['Too expensive', 'Missing something', 'Not using it', 'Moving elsewhere', 'Other'],
  onCancel,
  onKeep,
}: CancelPlanProps) {
  const [reason, setReason] = useState<string>();
  const [months, setMonths] = useState(pause?.months[0] ?? 1);
  const [done, setDone] = useState<'cancelled' | 'paused'>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const day = sayDay(ends);

  if (done) {
    return (
      <div className="part-panel part-cancel" role="status">
        <h2>{done === 'paused' ? `Paused for ${months} months` : `${plan} is cancelled`}</h2>
        <p>
          {done === 'paused'
            ? 'Nothing is charged while it is paused. It starts again by itself.'
            : `Everything works until ${day}. Nothing more is charged.`}
        </p>
        <Button quiet onClick={onKeep}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <div className="part-panel part-cancel">
      <h2>Cancel the {plan} plan?</h2>
      <p>
        Everything works until <strong>{day}</strong>. Nothing more is charged.
      </p>
      <div className="part-cancel-lists">
        <section aria-label="What stops">
          <h3>Stops on {day}</h3>
          <ul>
            {lost.map((each) => (
              <li key={each} data-lost="">
                <Icon name="cross" />
                {each}
              </li>
            ))}
          </ul>
        </section>
        {kept && (
          <section aria-label="What stays">
            <h3>Stays yours</h3>
            <ul>
              {kept.map((each) => (
                <li key={each}>
                  <Icon name="check" />
                  {each}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {pause && (
        <section className="part-cancel-pause" aria-label="Pause">
          <div>
            <h3>Pause instead</h3>
            <p>Pay nothing and keep everything as it is.</p>
          </div>
          <SegmentedControl
            label="Pause for"
            value={String(months)}
            onChange={(next) => setMonths(Number(next))}
            options={pause.months.map((each) => ({
              value: String(each),
              label: each === 1 ? '1 month' : `${each} months`,
            }))}
          />
          <Button
            quiet
            busy={isBusy('pause')}
            onClick={() =>
              run(
                'pause',
                () => pause.onPause(months),
                () => setDone('paused'),
              )
            }
          >
            Pause plan
          </Button>
        </section>
      )}
      <Select
        label="Why are you leaving?"
        optional
        value={reason}
        onChange={setReason}
        options={reasons.map((each) => ({ value: each, label: each }))}
      />
      <div className="part-cancel-foot">
        <Status problem={failure('cancel') ?? failure('pause')}>{null}</Status>
        <Button quiet onClick={onKeep}>
          Keep plan
        </Button>
        <Button
          danger
          busy={isBusy('cancel')}
          onClick={() =>
            run(
              'cancel',
              () => onCancel(reason),
              () => setDone('cancelled'),
            )
          }
        >
          Cancel plan
        </Button>
      </div>
    </div>
  );
}
