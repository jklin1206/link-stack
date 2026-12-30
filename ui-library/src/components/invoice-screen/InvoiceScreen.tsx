'use client';
import { useState } from 'react';
import type { AppFrameProps } from '../app-frame/AppFrame';
import { Button, Tag, type Tone } from '../../base/Controls';
import { sayDay, useToday, type Day } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { stateOf, totalsOf, type InvoiceData } from '../../base/invoice';
import { InvoiceDocument, type InvoiceDocumentProps } from '../invoice-document/InvoiceDocument';
import { Menu, type MenuEntry } from '../menu/Menu';
import { RecordPayment, type Payment } from '../record-payment/RecordPayment';
import { RefundDialog } from '../refund-dialog/RefundDialog';
import { ScreenFrame } from '../../base/ScreenFrame';
import { Timeline, type TimelineProps } from '../timeline/Timeline';
import { TopBar } from '../top-bar/TopBar';
import { useTasks } from '../../base/useTasks';
import './InvoiceScreen.css';

export type InvoiceScreenProps = {
  menu?: AppFrameProps['menu'] | undefined;
  invoice: InvoiceData;
  /** Not sent yet. The main action is then to send it. */
  draft?: boolean | undefined;
  today?: Day | undefined;
  /** What happened, the newest first. */
  history: TimelineProps['events'];
  payments: { id: string; amount: number; day: Day; method: string; refunded?: number }[];
  onBack?: (() => void) | undefined;
  onSend: () => void | Promise<void>;
  onRemind: () => void | Promise<void>;
  onRecordPayment: (payment: Payment) => void | Promise<void>;
  onRefund: (paymentId: string, amount: number, reason: string) => void | Promise<void>;
  onCredit: (amount: number, reason: string) => void | Promise<void>;
  onDownload?: (() => void | Promise<void>) | undefined;
  /** More actions behind the dots, such as "Duplicate". */
  more?: MenuEntry[] | undefined;
  loading?: boolean | undefined;
  problem?: InvoiceDocumentProps['problem'];
};

export function InvoiceScreen({
  menu,
  invoice,
  draft,
  today: given,
  history,
  payments,
  onBack,
  onSend,
  onRemind,
  onRecordPayment,
  onRefund,
  onCredit,
  onDownload,
  more = [],
  loading,
  problem,
}: InvoiceScreenProps) {
  const now = useToday();
  const today = given ?? now;
  const [dialog, setDialog] = useState<'record' | 'credit' | { refund: string }>();
  const [said, setSaid] = useState<string>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const { currency = 'USD', customer } = invoice;
  const totals = totalsOf(invoice);
  const money = (amount: number) => format.number(amount, { style: 'currency', currency });
  const state: { text: string; tone: Tone } = draft
    ? { text: 'Draft', tone: 'plain' }
    : stateOf(invoice, today);
  const owes = !draft && totals.owed > 0;
  const refunded = payments.find((each) => typeof dialog === 'object' && each.id === dialog.refund);
  const isReady = !loading && !problem;
  const act = (key: string, action: () => void | Promise<void>, done: string) => {
    setSaid(undefined);
    void run(key, action, () => setSaid(done));
  };
  const close = (open: boolean) => !open && setDialog(undefined);

  return (
    <ScreenFrame menu={menu}>
      <TopBar
        title={invoice.number}
        lead={customer.name}
        start={onBack && <IconButton icon="left" label="Back" onClick={onBack} />}
      >
        {isReady && draft && (
          <Button
            icon="send"
            busy={isBusy('send')}
            onClick={() => act('send', onSend, `Sent to ${customer.email ?? customer.name}.`)}
          >
            Send invoice
          </Button>
        )}
        {isReady && owes && (
          <>
            <Button
              quiet
              icon="bell"
              busy={isBusy('remind')}
              onClick={() =>
                act('remind', onRemind, `Reminder sent to ${customer.email ?? customer.name}.`)
              }
            >
              Remind
            </Button>
            <Button onClick={() => setDialog('record')}>Record payment</Button>
          </>
        )}
        <Menu
          align="end"
          trigger={<IconButton icon="more" label="More actions" />}
          items={[
            ...(onDownload
              ? [
                  {
                    label: 'Download PDF',
                    icon: 'download' as const,
                    onPress: () => act('download', onDownload, 'The PDF is in your downloads.'),
                  },
                ]
              : []),
            { label: 'Print', icon: 'print' as const, onPress: () => window.print() },
            ...(owes
              ? [
                  {
                    label: 'Give credit',
                    icon: 'undo' as const,
                    onPress: () => setDialog('credit'),
                  },
                ]
              : []),
            ...more,
          ]}
        />
      </TopBar>
      <div className="part-inv-screen">
        <InvoiceDocument invoice={invoice} state={state} loading={loading} problem={problem} />
        {isReady && (
          <aside aria-label="Payments and history">
            <div className="part-inv-sum">
              <span>{totals.owed > 0 ? 'Still owed' : 'Paid in full'}</span>
              <strong>{money(totals.owed > 0 ? totals.owed : totals.total)}</strong>
              <p>
                <Tag tone={state.tone}>{state.text}</Tag>
                <span>Due {sayDay(invoice.due)}</span>
              </p>
              <span role="status">{said}</span>
              {['send', 'remind', 'download'].map(
                (key) =>
                  failure(key) && (
                    <span key={key} className="part-problem" role="alert">
                      {failure(key)}
                    </span>
                  ),
              )}
            </div>
            <section aria-label="Payments">
              <h2>Payments</h2>
              {payments.length === 0 ? (
                <EmptyState title="No payments yet" />
              ) : (
                <ul>
                  {payments.map((payment) => {
                    const left = payment.amount - (payment.refunded ?? 0);
                    return (
                      <li key={payment.id}>
                        <div>
                          <strong>{money(payment.amount)}</strong>
                          <span>
                            {payment.method}, {sayDay(payment.day)}
                          </span>
                          {!!payment.refunded && <span>{money(payment.refunded)} refunded</span>}
                        </div>
                        {left > 0 && (
                          <Button
                            quiet
                            aria-label={`Refund the payment of ${money(payment.amount)}`}
                            onClick={() => setDialog({ refund: payment.id })}
                          >
                            Refund
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <section aria-label="History">
              <h2>History</h2>
              <Timeline events={history} />
            </section>
          </aside>
        )}
      </div>
      <RecordPayment
        open={dialog === 'record'}
        onOpenChange={close}
        owed={totals.owed}
        currency={currency}
        number={invoice.number}
        onRecord={onRecordPayment}
      />
      <RefundDialog
        kind="credit"
        open={dialog === 'credit'}
        onOpenChange={close}
        most={totals.owed}
        currency={currency}
        customer={customer.name}
        onConfirm={({ amount, reason }) => onCredit(amount, reason)}
      />
      <RefundDialog
        open={typeof dialog === 'object'}
        onOpenChange={close}
        most={refunded ? refunded.amount - (refunded.refunded ?? 0) : 0}
        currency={currency}
        customer={customer.name}
        onConfirm={({ amount, reason }) => onRefund(refunded!.id, amount, reason)}
      />
    </ScreenFrame>
  );
}
