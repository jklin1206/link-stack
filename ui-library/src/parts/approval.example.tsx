import { useState } from 'react';
import { Approval } from '../ui/Approval';

type Answer = 'approved' | 'rejected' | undefined;

export default function Example() {
  const [answer, setAnswer] = useState<Answer>();
  return (
    <Approval
      title="Pay Harbor Tooling $1,520"
      approveLabel="Pay"
      facts={[
        { name: 'Invoice', value: 'INV-2207' },
        { name: 'Matches', value: 'Order 4021' },
        { name: 'From', value: 'Main account' },
      ]}
      answer={answer}
      outcome={answer === 'approved' ? 'It leaves the bank today.' : 'The agent told Harbor.'}
      onApprove={async () => {
        await new Promise((done) => setTimeout(done, 700));
        setAnswer('approved');
      }}
      onReject={() => setAnswer('rejected')}
    />
  );
}

export function WithValues() {
  const [answer, setAnswer] = useState<Answer>();
  const [at, setAt] = useState<number>();
  const [kilos, setKilos] = useState('');
  return (
    <Approval
      title="Order flour for Tuesday"
      from="Stock agent"
      reason="Two bags are left, and Tuesday needs five."
      approveLabel="Order"
      askReason
      changes={[{ name: 'Flour on Tuesday', before: '50 kg', after: '125 kg' }]}
      fields={[
        {
          id: 'amount',
          label: 'Kilos',
          value: '75',
          type: 'number',
          required: true,
          validate: (value) =>
            Number(value) > 0 && Number(value) <= 200 ? undefined : 'Give an amount up to 200.',
        },
        {
          id: 'note',
          label: 'Note to the mill',
          value: 'Please bring it before six.',
          type: 'multiline',
        },
      ]}
      answer={answer}
      by="Dana Reyes"
      at={at}
      outcome={answer === 'approved' ? `${kilos} kg ordered` : 'Nothing changed'}
      onApprove={(values) => {
        setKilos(values?.amount ?? '');
        setAt(Date.now());
        setAnswer('approved');
      }}
      onReject={() => {
        setAt(Date.now());
        setAnswer('rejected');
      }}
      onUndo={() => setAnswer(undefined)}
    />
  );
}

export function InAList() {
  const [done, setDone] = useState<Record<string, Answer>>({});
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {[
        { id: 'a', title: 'Send PO 4830 to Kestrel Supply', verb: 'Send', value: '$212.40' },
        { id: 'b', title: 'Move the Dayton delivery to Monday', verb: 'Move', value: 'Jan 18' },
      ].map((each) => (
        <Approval
          key={each.id}
          title={each.title}
          from="Orders agent"
          defaultOpen={false}
          approveLabel={each.verb}
          facts={[{ name: 'Value', value: each.value }]}
          answer={done[each.id]}
          onApprove={() => setDone({ ...done, [each.id]: 'approved' })}
          onReject={() => setDone({ ...done, [each.id]: 'rejected' })}
        />
      ))}
    </div>
  );
}

export function ThatDestroys() {
  const [answer, setAnswer] = useState<Answer>();
  return (
    <Approval
      danger
      title="Delete 12 photos of the spring garden"
      reason="Each one has a sharper copy. These cannot come back."
      approveLabel="Delete 12 photos"
      rejectLabel="Keep them"
      answer={answer}
      onApprove={() => setAnswer('approved')}
      onReject={() => setAnswer('rejected')}
    />
  );
}
