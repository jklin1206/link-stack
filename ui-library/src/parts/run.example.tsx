import { useEffect, useState } from 'react';
import { Run, type RunStep } from '../ui/Run';

const steps: RunStep[] = [
  { id: 'read', doing: 'Reading the request', done: 'Read the request', result: '40 mills' },
  { id: 'quotes', doing: 'Comparing the quotes', done: 'Compared the quotes', result: '3 quotes' },
  { id: 'dates', doing: 'Checking the dates', done: 'Checked the dates', result: '1 is late' },
  { id: 'fill', doing: 'Filling in the order', done: 'Filled in the order', result: '$1,520' },
];

export default function Example() {
  const [doneCount, setDoneCount] = useState(2);
  const [isStopped, setStopped] = useState(false);
  const isFinished = doneCount === steps.length;

  // Stands in for the agent. In an app, set `doneCount` from its events.
  useEffect(() => {
    if (isStopped || isFinished) return;
    const timer = setTimeout(() => setDoneCount(doneCount + 1), 1700);
    return () => clearTimeout(timer);
  }, [doneCount, isStopped, isFinished]);

  return (
    <Run
      title="Order end mills"
      steps={steps}
      doneCount={doneCount}
      state={isFinished ? 'finished' : isStopped ? 'stopped' : 'working'}
      onStop={() => setStopped(true)}
      onContinue={() => setStopped(false)}
      onRunAgain={() => setDoneCount(0)}
    />
  );
}
