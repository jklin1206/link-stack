'use client';
import { useState, type ReactNode } from 'react';
import {
  CardField,
  checkCard,
  emptyCard,
  type Card,
  type CardProblems,
} from '../card-field/CardField';
import { Button, Icon, Tag } from '../../base/Controls';
import { sayDay, useToday, type Day } from '../../base/dates';
import { format } from '../format/format';
import { stateOf, totalsOf, type InvoiceData } from '../../base/invoice';
import { InvoiceDocument } from '../invoice-document/InvoiceDocument';
import { NumberField } from '../number-field/NumberField';
import { RadioGroup } from '../radio-group/RadioGroup';
import { ScreenFrame } from '../../base/ScreenFrame';
import { Skeleton } from '../skeleton/Skeleton';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './PayScreen.css';

export type PayScreenProps = {
  /** Left out while it loads, or when the link leads nowhere. */
  invoice?: InvoiceData | undefined;
  /** Takes the money. Hand the card to the payment service. Throw a `Failure` with why it was declined. */
  onPay: (payment: { amount: number; card: Card; name: string }) => void | Promise<void>;
  /** Lets the customer pay a part, of at least this much. */
  leastPart?: number | undefined;
  /** Shown after it is paid, such as a button that downloads the receipt. */
  onReceipt?: (() => void | Promise<void>) | undefined;
  today?: Day | undefined;
  loading?: boolean | undefined;
  /** The page did not load. A link that leads nowhere is `invoice` left out, without this. */
  problem?: { text: string; onRetry: () => void | Promise<void> } | undefined;
  /** Who to ask, under the form. */
  help?: ReactNode;
};

export function PayScreen({
  invoice,
  onPay,
  leastPart,
  onReceipt,
  today: given,
  loading,
  problem,
  help,
}: PayScreenProps) {
  const now = useToday();
  const today = given ?? now;
  const [card, setCard] = useState(emptyCard);
  const [name, setName] = useState('');
  const [how, setHow] = useState('all');
  const [part, setPart] = useState<number | null>(null);
  const [problems, setProblems] = useState<CardProblems & { name?: string; part?: string }>({});
  const [done, setDone] = useState<number>();
  const [isShown, setShown] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });

  if (problem || loading || !invoice) {
    return (
      <ScreenFrame width="narrow">
        <div className="part-panel part-pay-none" role={problem ? 'alert' : undefined}>
          {loading ? (
            <Skeleton count={5} label="Loading the invoice" />
          ) : (
            <>
              <Icon name={problem ? 'warning' : 'link'} />
              <h1>{problem ? problem.text : 'This payment link does not work'}</h1>
              <p>
                {problem
                  ? 'Nothing was charged.'
                  : 'It may be mistyped or taken back. Ask the sender for a new one.'}
              </p>
              {problem && (
                <Button quiet busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
                  Try again
                </Button>
              )}
            </>
          )}
        </div>
      </ScreenFrame>
    );
  }

  const { currency = 'USD', seller } = invoice;
  const totals = totalsOf(invoice);
  const money = (amount: number) => format.number(amount, { style: 'currency', currency });
  const state = stateOf(invoice, today);
  const isPaid = totals.owed === 0;
  const amount = how === 'part' ? (part ?? 0) : totals.owed;
  const paidNow = done ?? totals.paid;

  const pay = () => {
    const found: typeof problems = checkCard(card);
    if (!name.trim()) found.name = 'Type the name on the card.';
    if (how === 'part') {
      if (!part) found.part = 'Type how much to pay.';
      else if (part < (leastPart ?? 0)) found.part = `The least is ${money(leastPart ?? 0)}.`;
      else if (part > totals.owed) found.part = `At most ${money(totals.owed)} is owed.`;
    }
    setProblems(found);
    if (Object.keys(found).length) return;
    void run(
      'pay',
      () => onPay({ amount, card, name }),
      () => {
        setDone(amount);
        setCard(emptyCard);
        setHow('all');
        setPart(null);
      },
    );
  };

  return (
    <ScreenFrame>
      <div className="part-pay">
        <section className="part-pay-side" aria-label="Payment">
          <header>
            <span className="part-pay-mark" style={{ background: seller.color }} aria-hidden="true">
              {seller.logo ?? seller.name.slice(0, 1)}
            </span>
            <strong>{seller.name}</strong>
          </header>
          {isPaid ? (
            <div className="part-panel part-pay-done" role="status">
              <span className="part-pay-tick">
                <Icon name="check" />
              </span>
              <h1>Invoice {invoice.number} is paid</h1>
              <p className="part-pay-amount">{money(done ?? totals.total)}</p>
              <p>
                {done === undefined ? 'Nothing more is owed.' : 'Payment received. Thank you.'}
                {invoice.customer.email && ` The receipt goes to ${invoice.customer.email}.`}
              </p>
              {onReceipt && (
                <Button
                  quiet
                  icon="download"
                  busy={isBusy('receipt')}
                  onClick={() => run('receipt', onReceipt)}
                >
                  Download receipt
                </Button>
              )}
            </div>
          ) : (
            <form
              className="part-panel part-pay-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                pay();
              }}
            >
              <div className="part-pay-due">
                <h1>
                  {paidNow > 0 ? 'Still to pay' : 'Amount due'}
                  <span className="part-hidden"> to {seller.name}</span>
                </h1>
                <p className="part-pay-amount">{money(totals.owed)}</p>
                <p>
                  <span>Due {sayDay(invoice.due)}</span>
                  {state.tone !== 'busy' && <Tag tone={state.tone}>{state.text}</Tag>}
                </p>
                {totals.paid > 0 && (
                  <p>
                    {money(totals.paid)} of {money(totals.total)} is paid.
                  </p>
                )}
                {done !== undefined && (
                  <p className="part-pay-part" role="status">
                    <Icon name="check" />
                    Payment of {money(done)} received.
                  </p>
                )}
              </div>
              {leastPart !== undefined && totals.owed > leastPart && (
                <RadioGroup
                  label="How much to pay"
                  hideLabel
                  cards
                  value={how}
                  onChange={setHow}
                  options={[
                    { value: 'all', label: `All, ${money(totals.owed)}` },
                    { value: 'part', label: 'A part of it' },
                  ]}
                />
              )}
              {how === 'part' && (
                <NumberField
                  label="Amount to pay now"
                  format={{ style: 'currency', currency }}
                  min={0}
                  value={part}
                  onChange={setPart}
                  problem={problems.part}
                  hint={
                    part && part <= totals.owed
                      ? `${money(totals.owed - part)} stays owed.`
                      : undefined
                  }
                />
              )}
              <CardField
                value={card}
                onChange={(next) => {
                  setCard(next);
                  setProblems({});
                }}
                problems={problems}
                disabled={isBusy('pay')}
              />
              <TextField
                label="Name on card"
                autoComplete="cc-name"
                value={name}
                onChange={setName}
                problem={problems.name}
              />
              {failure('pay') && (
                <div className="part-pay-declined" role="alert">
                  <Icon name="warning" />
                  <div>
                    <strong>The payment did not go through</strong>
                    <span>{failure('pay')} You were not charged.</span>
                  </div>
                </div>
              )}
              <Button type="submit" busy={isBusy('pay')}>
                {amount > 0 ? `Pay ${money(amount)}` : 'Pay'}
              </Button>
              <p className="part-pay-safe">
                <Icon name="lock" />
                Encrypted. {seller.name} never sees the card number.
              </p>
            </form>
          )}
          {help && <p className="part-pay-help">{help}</p>}
        </section>
        <section
          className="part-pay-paper"
          aria-label="Invoice"
          data-shown={isShown ? '' : undefined}
        >
          <button
            type="button"
            className="part-pay-show"
            aria-expanded={isShown}
            onClick={() => setShown(!isShown)}
          >
            <Icon name="file" />
            {isShown ? 'Hide the invoice' : `View invoice ${invoice.number}`}
            <Icon name={isShown ? 'up' : 'down'} />
          </button>
          <InvoiceDocument invoice={invoice} state={state.tone === 'busy' ? undefined : state} />
        </section>
      </div>
    </ScreenFrame>
  );
}
