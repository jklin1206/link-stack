import { useState } from 'react';
import { Button } from '../../base/Controls';
import { GettingStarted } from './GettingStarted';

const steps = [
  {
    id: 'mail',
    title: 'Connect your mail',
    line: 'The agent then finds new invoices by itself.',
    label: 'Connect mail',
  },
  {
    id: 'list',
    title: 'Bring your suppliers',
    line: 'A file with names and emails is enough.',
    label: 'Choose a file',
  },
  {
    id: 'people',
    title: 'Invite your team',
    line: 'They can answer the agent when you are away.',
    label: 'Invite people',
  },
];

export default function Example() {
  const [done, setDone] = useState(['mail']);
  const [isHidden, setHidden] = useState(false);
  if (isHidden) {
    return (
      <Button quiet onClick={() => setHidden(false)}>
        Show the first steps
      </Button>
    );
  }
  return (
    <GettingStarted
      title="Set up Harbor Tooling"
      onHide={() => setHidden(true)}
      steps={steps.map(({ label, ...step }) => ({
        ...step,
        done: done.includes(step.id),
        action: { label, onPress: () => setDone([...done, step.id]) },
      }))}
    />
  );
}
