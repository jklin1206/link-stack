import { useState } from 'react';
import { Webhooks, type Delivery, type Endpoint } from '../ui/Webhooks';

const events = [
  { id: 'invoice.sent', line: 'An invoice goes to a customer' },
  { id: 'invoice.paid', line: 'An invoice is paid in full' },
  { id: 'payment.refunded', line: 'Money goes back' },
];
const sent: Delivery[] = [
  {
    id: 'd2',
    endpoint: 'e1',
    event: 'invoice.paid',
    at: 'Jan 14, 9:02 AM',
    status: 500,
    ms: 1240,
    request: '{\n  "event": "invoice.paid",\n  "invoice": "INV-2027-014"\n}',
    response: '{\n  "error": "database is locked"\n}',
  },
  {
    id: 'd1',
    endpoint: 'e1',
    event: 'invoice.sent',
    at: 'Jan 13, 4:30 PM',
    status: 200,
    ms: 86,
    request: '{\n  "event": "invoice.sent",\n  "invoice": "INV-2027-015"\n}',
    response: 'ok',
  },
];

export default function Example() {
  const [endpoints, setEndpoints] = useState<Endpoint[]>([
    {
      id: 'e1',
      url: 'https://books.meridian.example/hooks/billing',
      events: ['invoice.sent', 'invoice.paid'],
      on: true,
    },
  ]);
  const [deliveries, setDeliveries] = useState(sent);
  return (
    <Webhooks
      endpoints={endpoints}
      events={events}
      deliveries={deliveries}
      onCreate={async (url, chosen) => {
        await new Promise((done) => setTimeout(done, 400));
        setEndpoints((old) => [
          ...old,
          { id: `e${old.length + 1}`, url, events: chosen, on: true },
        ]);
        return 'example_signing_secret_7f31c9';
      }}
      onToggle={(id, on) =>
        setEndpoints((old) => old.map((each) => (each.id === id ? { ...each, on } : each)))
      }
      onRemove={(id) => setEndpoints((old) => old.filter((each) => each.id !== id))}
      onRetry={async (id) => {
        await new Promise((done) => setTimeout(done, 500));
        setDeliveries((old) =>
          old.map((each) => (each.id === id ? { ...each, status: 200, response: 'ok' } : each)),
        );
      }}
    />
  );
}
