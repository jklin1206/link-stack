import { InvoiceDocument } from '../ui/InvoiceDocument';

export default function Example() {
  return (
    <InvoiceDocument
      state={{ text: 'Partly paid', tone: 'you' }}
      invoice={{
        number: 'INV-2027-014',
        seller: {
          name: 'Meridian Studio',
          color: '#3b5bdb',
          lines: ['18 Canal Street', '1017 RC Amsterdam'],
          taxId: 'VAT NL 8542 19 663 B01',
        },
        customer: {
          name: 'Halloway & Finch Architects',
          lines: ['240 Mercer Row', 'Bristol BS2 0QP'],
          email: 'accounts@halloway.example',
        },
        issued: '2027-01-04',
        due: '2027-02-03',
        reference: 'PO 5521',
        currency: 'USD',
        taxRates: [
          { id: 'std', name: 'VAT', rate: 0.2 },
          { id: 'low', name: 'VAT', rate: 0.09 },
        ],
        discount: { kind: 'percent', value: 5 },
        paid: 4000,
        lines: [
          {
            id: '1',
            name: 'Design work',
            note: 'Dec 1 – 31, 2026',
            count: 62.5,
            unit: 'h',
            price: 120,
            tax: 'std',
          },
          { id: '2', name: 'Site photography', count: 2, unit: 'days', price: 850, tax: 'std' },
          { id: '3', name: 'Printed lookbooks', count: 150, price: 11.4, tax: 'low' },
        ],
        notes: 'Thank you for the work together this quarter.',
        terms: 'Bank transfer to NL91 MERI 0417 1643 00, with the invoice number.',
      }}
    />
  );
}
