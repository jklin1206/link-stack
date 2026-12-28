import { useState } from 'react';
import { Message, type MessageAttachment } from '../ui/Message';

const models = [
  { value: 'quick', label: 'Quick', line: 'Answers and look-ups in a few seconds' },
  { value: 'careful', label: 'Careful', line: 'Checks each step. Slower and costs more' },
];

export default function Example() {
  const [sent, setSent] = useState<string>();
  const [speed, setSpeed] = useState('Fast');

  return (
    <Message
      placeholder="Ask about this order"
      about="End mills"
      choice={{ label: 'Speed', options: ['Fast', 'Careful'], value: speed, onChange: setSpeed }}
      sent={sent}
      onSend={setSent}
    />
  );
}

export function WithFiles() {
  const [text, setText] = useState('');
  const [model, setModel] = useState('quick');
  const [files, setFiles] = useState<MessageAttachment[]>([
    { id: '1', name: 'harbor-invoice-2207.pdf', size: 214_000 },
    { id: '2', name: 'delivery-photos.zip', size: 8_400_000, progress: 0.4 },
  ]);
  return (
    <Message
      placeholder="Ask or give a job"
      value={text}
      onChange={setText}
      attachments={files}
      onAttach={(added) =>
        setFiles((now) => [
          ...now,
          ...added.map((file) => ({
            id: `${file.name}-${now.length}`,
            name: file.name,
            size: file.size,
            type: file.type,
          })),
        ])
      }
      onRemoveAttachment={(id) => setFiles((now) => now.filter((file) => file.id !== id))}
      model={{ label: 'Model', options: models, value: model, onChange: setModel }}
      onSend={() => setFiles([])}
    />
  );
}

export function Blocked() {
  return (
    <Message
      placeholder="Ask or give a job"
      blocked={{
        reason: 'The monthly limit of $250 is reached.',
        action: { label: 'Raise the limit', onPress: () => {} },
      }}
      onSend={() => {}}
    />
  );
}
