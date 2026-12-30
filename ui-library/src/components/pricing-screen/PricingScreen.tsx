'use client';
import { useState, type ReactNode } from 'react';
import { Accordion } from '../accordion/Accordion';
import { Icon } from '../../base/Controls';
import { PlanCards, type PlanCardsProps } from '../plan-cards/PlanCards';
import { ScreenFrame } from '../../base/ScreenFrame';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import './PricingScreen.css';

export type PricingScreenProps = {
  brand: ReactNode;
  /** Beside the brand, such as a "Sign in" button. */
  head?: ReactNode;
  title: string;
  line?: string;
  plans: PlanCardsProps;
  /** Each row has one value for each plan, in the order of the plans. `true` is a check. */
  compare?: { name: string; rows: { name: string; values: (string | boolean)[] }[] }[];
  questions?: { id: string; question: string; answer: string }[];
};

export function PricingScreen({
  brand,
  head,
  title,
  line,
  plans,
  compare,
  questions,
}: PricingScreenProps) {
  const [shown, setShown] = useState(plans.recommended ?? plans.plans[0]?.id ?? '');
  return (
    <ScreenFrame>
      <header className="part-price-head">
        <strong>{brand}</strong>
        {head}
      </header>
      <div className="part-price-title">
        <h1>{title}</h1>
        {line && <p>{line}</p>}
      </div>
      <PlanCards {...plans} />
      {compare && (
        <section className="part-price-compare" aria-label="Compare the plans">
          <h2>Compare the plans</h2>
          <div className="part-price-pick">
            <SegmentedControl
              label="Plan shown"
              value={shown}
              onChange={setShown}
              options={plans.plans.map((plan) => ({ value: plan.id, label: plan.name }))}
            />
          </div>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="part-hidden">Feature</span>
                </th>
                {plans.plans.map((plan) => (
                  <th key={plan.id} scope="col" data-off={plan.id !== shown || undefined}>
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            {compare.map((group) => (
              <tbody key={group.name}>
                <tr className="part-price-group">
                  <th scope="colgroup" colSpan={plans.plans.length + 1}>
                    {group.name}
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    {row.values.map((value, at) => (
                      <td
                        key={plans.plans[at]?.id ?? at}
                        data-off={plans.plans[at]?.id !== shown || undefined}
                      >
                        {value === true ? (
                          <>
                            <Icon name="check" />
                            <span className="part-hidden">Included</span>
                          </>
                        ) : value === false ? (
                          <>
                            <span aria-hidden="true">—</span>
                            <span className="part-hidden">Not included</span>
                          </>
                        ) : (
                          value
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </section>
      )}
      {questions && (
        <section className="part-price-questions" aria-label="Questions">
          <h2>Questions</h2>
          <Accordion
            items={questions.map((each) => ({
              id: each.id,
              title: each.question,
              content: each.answer,
            }))}
          />
        </section>
      )}
    </ScreenFrame>
  );
}
