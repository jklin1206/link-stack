'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import { Button, Tag, type Tone } from '../../base/Controls';
import { sayDay } from '../../base/dates';
import { format } from '../format/format';
import { amountOf, totalsOf, type InvoiceData, type Party } from '../../base/invoice';
import { Skeleton } from '../skeleton/Skeleton';
import { useTasks } from '../../base/useTasks';
import './InvoiceDocument.css';

export type InvoiceDocumentProps = {
  invoice: InvoiceData;
  /** Beside the number, such as "Paid". */
  state?: { text: string; tone: Tone } | undefined;
  loading?: boolean | undefined;
  problem?: { text: string; onRetry: () => void | Promise<void> } | undefined;
};

function Who({ label, party }: { label: string; party: Party }) {
  return (
    <div className="part-inv-who">
      <span>{label}</span>
      <strong>{party.name}</strong>
      {party.lines?.map((line) => (
        <span key={line}>{line}</span>
      ))}
      {party.email && <span>{party.email}</span>}
      {party.taxId && <span>{party.taxId}</span>}
    </div>
  );
}

export function InvoiceDocument({ invoice, state, loading, problem }: InvoiceDocumentProps) {
  const root = useRef<HTMLElement>(null);
  const { isBusy, run } = useTasks();
  const { seller, customer, currency = 'USD', lines } = invoice;
  const totals = totalsOf(invoice);
  const money = (amount: number) => format.number(amount, { style: 'currency', currency });
  const hasTax = totals.taxes.length > 0;

  // The paper alone goes to the printer: a copy of it sits beside the app while the page prints.
  useEffect(() => {
    let copy: HTMLElement | undefined;
    const done = () => {
      copy?.remove();
      copy = undefined;
    };
    const before = () => {
      const paper = root.current;
      if (!paper?.checkVisibility() || document.querySelector('.part-print')) return;
      copy = document.createElement('div');
      copy.className = 'part-print';
      copy.dataset['partTheme'] = 'light';
      copy.append(paper.cloneNode(true));
      document.body.append(copy);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', done);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', done);
      done();
    };
  }, []);

  if (problem) {
    return (
      <div className="part-panel part-invoice part-inv-note" role="alert">
        {problem.text}
        <Button quiet busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
          Try again
        </Button>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="part-panel part-invoice">
        <Skeleton count={6} label="Loading the invoice" />
      </div>
    );
  }

  return (
    <article
      ref={root}
      className="part-panel part-invoice"
      aria-label={`Invoice ${invoice.number}`}
      style={{ ['--part-brand' as string]: seller.color } as CSSProperties}
    >
      <header className="part-inv-head">
        <div className="part-inv-seller">
          <span className="part-inv-logo" aria-hidden="true">
            {seller.logo ?? seller.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{seller.name}</strong>
            {seller.lines?.map((line) => (
              <span key={line}>{line}</span>
            ))}
            {seller.taxId && <span>{seller.taxId}</span>}
          </div>
        </div>
        <div className="part-inv-title">
          <h2>Invoice</h2>
          <span>{invoice.number || 'No number yet'}</span>
          {state && <Tag tone={state.tone}>{state.text}</Tag>}
        </div>
      </header>

      <div className="part-inv-facts">
        <Who label="Billed to" party={customer.name ? customer : { name: 'No customer yet' }} />
        <dl>
          <div>
            <dt>Issued</dt>
            <dd>{sayDay(invoice.issued)}</dd>
          </div>
          <div>
            <dt>Due</dt>
            <dd>{sayDay(invoice.due)}</dd>
          </div>
          {invoice.reference && (
            <div>
              <dt>Reference</dt>
              <dd>{invoice.reference}</dd>
            </div>
          )}
        </dl>
      </div>

      <table>
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col">Quantity</th>
            <th scope="col">Price</th>
            {hasTax && <th scope="col">Tax</th>}
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr className="part-inv-empty">
              <td colSpan={5}>No lines yet</td>
            </tr>
          )}
          {lines.map((line) => {
            const rate = totals.taxes.find((tax) => tax.id === line.tax);
            const count = `${format.number(line.count)}${line.unit ? ` ${line.unit}` : ''}`;
            return (
              <tr key={line.id}>
                <td>
                  {line.name || 'Unnamed line'}
                  {line.note && <span>{line.note}</span>}
                  <span className="part-inv-small">
                    {count} × {line.price === null ? '—' : money(line.price)}
                    {rate && `, ${format.percent(rate.rate)} tax`}
                  </span>
                </td>
                <td>{count}</td>
                <td>{line.price === null ? '—' : money(line.price)}</td>
                {hasTax && <td>{rate ? format.percent(rate.rate) : '—'}</td>}
                <td>{money(amountOf(line))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <dl className="part-inv-sums">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(totals.subtotal)}</dd>
        </div>
        {totals.discount > 0 && (
          <div>
            <dt>
              Discount
              {invoice.discount?.kind === 'percent' && `, ${invoice.discount.value}%`}
            </dt>
            <dd>{money(-totals.discount)}</dd>
          </div>
        )}
        {totals.taxes.map((tax) => (
          <div key={tax.id}>
            <dt>
              {tax.name} {format.percent(tax.rate)} on {money(tax.base)}
            </dt>
            <dd>{money(tax.amount)}</dd>
          </div>
        ))}
        <div className="part-inv-total">
          <dt>Total</dt>
          <dd>{money(totals.total)}</dd>
        </div>
        {totals.paid > 0 && (
          <div>
            <dt>Paid</dt>
            <dd>{money(-totals.paid)}</dd>
          </div>
        )}
        {totals.credited > 0 && (
          <div>
            <dt>Credit</dt>
            <dd>{money(-totals.credited)}</dd>
          </div>
        )}
        <div className="part-inv-owed">
          <dt>Amount due</dt>
          <dd>{money(totals.owed)}</dd>
        </div>
      </dl>

      {(invoice.notes || invoice.terms) && (
        <footer>
          {invoice.notes && <p>{invoice.notes}</p>}
          {invoice.terms && <p>{invoice.terms}</p>}
        </footer>
      )}
    </article>
  );
}
