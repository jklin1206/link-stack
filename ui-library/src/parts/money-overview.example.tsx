import { useState } from 'react';
import { MoneyOverview } from '../ui/MoneyOverview';

export default function Example() {
  const [said, setSaid] = useState('');
  return (
    <div
      className="part-box"
      style={{ display: 'grid', gap: 12, width: '100%', maxWidth: 1080, padding: 16 }}
    >
      <MoneyOverview
        owed={{ amount: 48260, count: 23 }}
        ageing={[
          { id: 'due', label: 'Not due yet', amount: 29800, count: 14 },
          { id: '30', label: '1 – 30 days late', amount: 11240, count: 6 },
          { id: '60', label: '31 – 60 days late', amount: 4820, count: 2 },
          { id: 'older', label: 'Over 60 days', amount: 2400, count: 1 },
        ]}
        received={{
          period: 'Last 6 months',
          before: 'the 6 months before',
          labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'],
          now: [21400, 26800, 24100, 31900, 28700, 34200],
          past: [19800, 22100, 23500, 24800, 30100, 26400],
        }}
        debtors={[
          { id: 'k', name: 'Kestrel Event Hire', amount: 2400, days: 74, invoices: 1 },
          { id: 'o', name: 'Osei Family Bakery', amount: 3180, days: 46, invoices: 2 },
          { id: 'h', name: 'Halloway & Finch Architects', amount: 7040, days: 18, invoices: 1 },
          { id: 'n', name: 'Northfield Primary School', amount: 1960, days: 6, invoices: 1 },
        ]}
        onOpen={(id) => setSaid(`Opened ${id}`)}
        onAge={(id) => setSaid(`Listing ${id}`)}
        onRemind={async () => {
          await new Promise((done) => setTimeout(done, 500));
          setSaid('Reminder sent');
        }}
      />
      <span role="status">{said}</span>
    </div>
  );
}
