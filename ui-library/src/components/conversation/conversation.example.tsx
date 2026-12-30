import { useState } from 'react';
import { Conversation, type Turn } from './Conversation';
import { Markdown } from '../markdown/Markdown';
import { Thinking } from '../thinking/Thinking';

export default function Example() {
  return (
    <Conversation
      turns={[
        { id: '1', from: 'person', content: 'Which gloves do we order most?' },
        { id: '2', from: 'agent', content: 'Nitrile, size L. 480 boxes in the last year.' },
        { id: '3', from: 'person', content: 'Can we get them cheaper?' },
      ]}
      working={<Thinking>Comparing 3 suppliers</Thinking>}
    />
  );
}

const day = 86_400_000;
const today = Date.now();
const answers = [
  'Kestrel sells the same box for **$6.10**, which is $1.30 less.',
  'Kestrel is cheaper: **$6.10** a box against $7.40. At 480 boxes that is $624 a year.',
];

export function WithActions() {
  const [asked, setAsked] = useState('Can we get the nitrile gloves cheaper?');
  const [version, setVersion] = useState(2);
  const [failed, setFailed] = useState(true);
  const turns: Turn[] = [
    { id: '1', from: 'person', content: asked, text: asked, at: today - day },
    {
      id: '2',
      from: 'agent',
      author: { name: 'Buying agent' },
      at: today - day,
      content: <Markdown text={answers[version - 1]!} />,
      text: answers[version - 1]!,
      versions: { at: version, total: answers.length, onMove: setVersion },
      facts: ['3 steps', '4.2s', '$0.02'],
    },
    { id: '3', from: 'person', content: 'Draft an order for 40 boxes.', at: today },
    {
      id: '4',
      from: 'agent',
      author: { name: 'Orders agent' },
      at: today,
      content: failed ? undefined : 'The draft is ready: 40 boxes, $244.',
      failed: failed
        ? { reason: 'The order system did not answer.', onRetry: () => setFailed(false) }
        : undefined,
    },
  ];
  return (
    <Conversation
      turns={turns}
      onRetry={() => setVersion(1)}
      onEdit={(_, text) => setAsked(text)}
      onFeedback={() => {}}
    />
  );
}
