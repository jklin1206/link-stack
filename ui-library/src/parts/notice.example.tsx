import { useState } from 'react';
import { Notice } from '../ui/Notice';

export default function Example() {
  return (
    <Notice
      tone="you"
      title="The price went up 9% since the last order."
      action={{ label: 'Compare', onPress: () => {} }}
    >
      Two other suppliers have it in stock.
    </Notice>
  );
}

export function Tones() {
  const [isShown, setShown] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 10, width: '100%' }}>
      {isShown && <Notice title="Prices are from Jan 12." onDismiss={() => setShown(false)} />}
      <Notice tone="busy" title="The agent is checking stock at three sites." />
      <Notice tone="ok" title="All 42 invoices match." />
      <Notice tone="bad" title="The bank refused the payment.">
        Check the account number, then send it again.
      </Notice>
    </div>
  );
}
