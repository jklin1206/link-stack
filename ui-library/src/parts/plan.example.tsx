import { useState } from 'react';
import { Plan } from '../ui/Plan';
import { Run } from '../ui/Run';

const steps = [
  { id: '1', text: 'Read what we paid in the last year' },
  { id: '2', text: 'Ask three suppliers for a price' },
  { id: '3', text: 'Compare price and delivery' },
  { id: '4', text: 'Write the order for you to check' },
];

export default function Example() {
  const [started, setStarted] = useState<typeof steps>();
  if (started) {
    return (
      <Run
        title="Find cheaper gloves"
        state="working"
        doneCount={0}
        steps={started.map(({ id, text }) => ({ id, doing: text, done: text }))}
        onStop={() => setStarted(undefined)}
      />
    );
  }
  return (
    <Plan
      title="Find cheaper gloves"
      steps={steps}
      promise="It orders nothing without you."
      onStart={setStarted}
    />
  );
}
