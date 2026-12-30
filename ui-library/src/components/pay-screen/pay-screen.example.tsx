import { useState } from 'react';
import { PayScreen } from './PayScreen';
import { totalsOf, type InvoiceData } from '../../base/invoice';
import { Failure } from '../../base/useTasks';

const invoice: InvoiceData = {
  number: 'INV-2027-014',
  seller: {
    name: 'Meridian Studio',
    color: '#3b5bdb',
    lines: ['18 Canal Street', '1017 RC Amsterdam'],
  },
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
  notes: 'Thank you for the work together this quarter.',
};

export default function Example() {
  const [paid, setPaid] = useState(0);
  return (
    <PayScreen
      invoice={{ ...invoice, paid }}
      today="2027-01-20"
      leastPart={500}
      onReceipt={() => {}}
      help="A question about this invoice? Write to billing@meridian.example."
      onPay={async ({ amount, card }) => {
        await new Promise((done) => setTimeout(done, 700));
        if (card.number.endsWith('0002')) throw new Failure('The bank declined the card.');
        setPaid((old) => Math.min(totalsOf(invoice).total, old + amount));
      }}
    />
  );
}

export function WrongLink() {
  return <PayScreen onPay={() => {}} />;
}

export function Late() {
  return <PayScreen invoice={{ ...invoice, paid: 3000 }} today="2027-02-15" onPay={() => {}} />;
}
