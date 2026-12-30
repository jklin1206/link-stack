import { useState } from 'react';
import { InvoiceScreen } from './InvoiceScreen';
import type { InvoiceData } from '../../base/invoice';

const wait = () => new Promise<void>((done) => setTimeout(done, 400));
const invoice: InvoiceData = {
  number: 'INV-2027-014',
  seller: { name: 'Meridian Studio', color: '#3b5bdb', lines: ['18 Canal Street', 'Amsterdam'] },
  customer: {
    name: 'Halloway & Finch Architects',
    lines: ['240 Mercer Row', 'Bristol BS2 0QP'],
    email: 'accounts@halloway.example',
  },
  issued: '2027-01-04',
  due: '2027-02-03',
  currency: 'USD',
  taxRates: [{ id: 'std', name: 'VAT', rate: 0.2 }],
  lines: [
    { id: '1', name: 'Design work', count: 62.5, unit: 'h', price: 120, tax: 'std' },
    { id: '2', name: 'Site photography', count: 2, unit: 'days', price: 850, tax: 'std' },
  ],
};

export default function Example() {
  const [payments, setPayments] = useState([
    { id: 'p1', amount: 4000, day: '2027-01-18', method: 'Bank transfer', refunded: 0 },
  ]);
  const [credited, setCredited] = useState(0);
  const [history, setHistory] = useState([
    { id: '3', title: 'Paid in part', time: 'Jan 18', tone: 'ok' as const },
    { id: '2', title: 'Seen by the customer', time: 'Jan 5' },
    { id: '1', title: 'Sent by Dana Reyes', time: 'Jan 4' },
  ]);
  const log = (title: string) =>
    setHistory((old) => [{ id: String(old.length + 1), title, time: 'Now' }, ...old]);
  const paid = payments.reduce((sum, each) => sum + each.amount - each.refunded, 0);
  return (
    <InvoiceScreen
      invoice={{ ...invoice, paid, credited }}
      today="2027-02-09"
      history={history}
      payments={payments}
      onBack={() => {}}
      onSend={wait}
      onRemind={async () => {
        await wait();
        log('Reminder sent');
      }}
      onRecordPayment={async ({ amount, day, method }) => {
        await wait();
        setPayments((old) => [
          { id: `p${old.length + 1}`, amount, day, method, refunded: 0 },
          ...old,
        ]);
        log('Payment recorded');
      }}
      onRefund={async (id, amount) => {
        await wait();
        setPayments((old) =>
          old.map((each) =>
            each.id === id ? { ...each, refunded: each.refunded + amount } : each,
          ),
        );
        log('Refund sent');
      }}
      onCredit={async (amount) => {
        await wait();
        setCredited((old) => old + amount);
        log('Credit given');
      }}
      onDownload={wait}
    />
  );
}
