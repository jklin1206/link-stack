import { useState } from 'react';
import { ReplyBox } from '../ui/ReplyBox';

export default function Example() {
  const [sent, setSent] = useState<string>();
  return (
    <div style={{ display: 'grid', gap: 8, width: '100%' }}>
      {sent && <p>{sent}</p>}
      <ReplyBox
        to={{ name: 'Maya Okafor', address: 'maya@fern.example' }}
        savedReplies={[
          {
            id: 'export',
            title: 'Export is on its way',
            text: 'Hi {first_name}, the export runs now. You will get it by email.',
          },
          {
            id: 'call',
            title: 'Offer a call',
            text: 'Hi {first_name}, shall we look at this together tomorrow?',
          },
        ]}
        onDraft={async (ask, write) => {
          const text = ask.shorter
            ? 'Hi Maya, export by month for now.'
            : 'Hi Maya, large exports time out at the moment. Until it is fixed, export one month at a time.';
          write(text);
          return { sources: [{ id: '1', title: 'Exports: size limits' }] };
        }}
        onSend={({ text, mode }) => {
          setSent(`${mode === 'note' ? 'Note' : 'Reply'}: ${text}`);
          return () => setSent(undefined);
        }}
      />
    </div>
  );
}
