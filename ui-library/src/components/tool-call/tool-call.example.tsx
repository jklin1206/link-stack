import { useState } from 'react';
import { Approval } from '../approval/Approval';
import { ToolCall, ToolCalls } from './ToolCall';

export default function Example() {
  const [started] = useState(() => Date.now() - 4000);
  const [answer, setAnswer] = useState<'approved' | 'rejected'>();
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ToolCalls
        summary="Read 3 orders and 2 emails"
        calls={[
          {
            id: '1',
            verb: 'Searched',
            object: 'open orders',
            icon: 'search',
            ms: 420,
            input: { status: 'open', due_before: '2027-01-18' },
            output: [
              { order: 'PO-6038', supplier: 'Harbor Tooling', days_late: 4 },
              { order: 'PO-4807', supplier: 'Kestrel Supply', days_late: 1 },
            ],
          },
          {
            id: '2',
            verb: 'Looked up',
            object: 'order #6038',
            icon: 'package',
            ms: 180,
            input: { order_id: 'PO-6038' },
            output: { status: 'Held at customs', total: 1520, paid: false },
          },
        ]}
      />
      <ToolCall verb="Reading" object="the Harbor emails" state="running" startedAt={started} />
      <ToolCall
        verb="Asked"
        object="the carrier for a new date"
        state="failed"
        error="The carrier did not answer within 30 seconds."
        input={{ tracking: 'HT-99120' }}
      />
      <ToolCall
        verb="Send"
        object="an email to Harbor"
        state={answer ? (answer === 'approved' ? 'done' : 'rejected') : 'approval'}
      >
        <Approval
          title="Send the customs form to Harbor"
          approveLabel="Send email"
          fields={[{ id: 'to', label: 'To', value: 'orders@harbor.example', required: true }]}
          answer={answer}
          onApprove={() => setAnswer('approved')}
          onReject={() => setAnswer('rejected')}
        />
      </ToolCall>
    </div>
  );
}
