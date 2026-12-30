'use client';
import type { AppFrameProps } from '../app-frame/AppFrame';
import { Button, Tag, type Tone } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { Notice, type NoticeProps } from '../notice/Notice';
import { PlanCards, type PlanCardsProps } from '../plan-cards/PlanCards';
import { ScreenFrame } from '../../base/ScreenFrame';
import { SettingsRows } from '../settings-rows/SettingsRows';
import { Skeleton } from '../skeleton/Skeleton';
import { Table } from '../table/Table';
import { TopBar } from '../top-bar/TopBar';
import { UsageList } from '../usage-list/UsageList';
import type { UsageMeterProps } from '../usage-meter/UsageMeter';
import './BillingScreen.css';

export type BillingScreenProps = {
  menu: AppFrameProps['menu'];
  title?: string;
  /** Something the person must do, such as a card that did not work. */
  notice?: NoticeProps;
  /** The plan now, with its price and the next bill. */
  current?: {
    name: string;
    /** Such as "$480". */
    price: string;
    /** Such as "each month for 12 people". */
    per: string;
    /** Such as { date: 'Feb 1', amount: '$480' }. */
    next?: { date: string; amount: string };
    onChange?: () => void;
    onCancel?: () => void;
  };
  usage: UsageMeterProps[];
  plans?: PlanCardsProps;
  /** How they pay, such as "Card that ends in 4417". Change it on the page of the payment service. */
  payment: { line: string; onChange: () => void };
  /** Where the bills go. */
  email: { line: string; onChange: () => void };
  bills: { id: string; date: string; amount: string; state: { text: string; tone: Tone } }[];
  onDownload: (id: string) => void;
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

export function BillingScreen({
  menu,
  title = 'Plan and bills',
  notice,
  current,
  usage,
  plans,
  payment,
  email,
  bills,
  onDownload,
  loading,
  problem,
}: BillingScreenProps) {
  return (
    <ScreenFrame menu={menu} width="normal">
      <TopBar title={title} />
      {notice && <Notice {...notice} />}
      {problem ? (
        <Notice
          tone="bad"
          title={problem.text}
          action={{ label: 'Try again', onPress: problem.onRetry }}
        />
      ) : loading ? (
        <Skeleton shape="card" count={3} label="Loading the plan" />
      ) : (
        <>
          {current && (
            <section className="part-panel part-bill-plan" aria-label="Your plan">
              <div>
                <h2>{current.name} plan</h2>
                <p className="part-bill-price">
                  <strong>{current.price}</strong> <span>{current.per}</span>
                </p>
              </div>
              {current.next && (
                <div>
                  <h2>Next bill</h2>
                  <p className="part-bill-next">
                    <strong>{current.next.amount}</strong> on {current.next.date}
                  </p>
                </div>
              )}
              <div className="part-bill-act">
                {current.onCancel && (
                  <Button quiet onClick={current.onCancel}>
                    Cancel plan
                  </Button>
                )}
                {current.onChange && <Button onClick={current.onChange}>Change plan</Button>}
              </div>
            </section>
          )}
          {usage.length > 0 && (
            <section aria-label="Usage">
              <h2>Usage</h2>
              <UsageList items={usage} />
            </section>
          )}
          {plans && (
            <section aria-label="All plans">
              <h2>Plans</h2>
              <PlanCards {...plans} />
            </section>
          )}
          <SettingsRows
            title="Payment"
            rows={[
              {
                id: 'payment',
                name: 'Pays with',
                line: payment.line,
                control: (
                  <Button quiet aria-label="Change how you pay" onClick={payment.onChange}>
                    Change
                  </Button>
                ),
              },
              {
                id: 'email',
                name: 'Bills go to',
                line: email.line,
                control: (
                  <Button quiet aria-label="Change where bills go" onClick={email.onChange}>
                    Change
                  </Button>
                ),
              },
            ]}
          />
          <section aria-label="Bills">
            <h2>Bills</h2>
            <Table
              label="Bills"
              rows={bills}
              idOf={(bill) => bill.id}
              nameOf={(bill) => bill.date}
              empty="The first bill comes at the end of the month."
              columns={[
                { id: 'date', name: 'Date', cell: (bill) => bill.date },
                {
                  id: 'state',
                  name: 'State',
                  cell: (bill) => <Tag tone={bill.state.tone}>{bill.state.text}</Tag>,
                },
                { id: 'amount', name: 'Amount', number: true, cell: (bill) => bill.amount },
                {
                  id: 'file',
                  name: '',
                  number: true,
                  cell: (bill) => (
                    <IconButton
                      icon="download"
                      label={`Download the bill of ${bill.date}`}
                      onClick={() => onDownload(bill.id)}
                    />
                  ),
                },
              ]}
            />
          </section>
        </>
      )}
    </ScreenFrame>
  );
}
