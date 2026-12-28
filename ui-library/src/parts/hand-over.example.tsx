import { useEffect, useState } from 'react';
import { HandOver } from '../ui/HandOver';

export default function Example() {
  const [steps, setSteps] = useState<{ id: string; text: string }[]>();
  const [doneCount, setDoneCount] = useState(0);
  const [isStopped, setStopped] = useState(false);
  const isFinished = steps !== undefined && doneCount >= steps.length;
  useEffect(() => {
    if (!steps || isStopped || isFinished) return;
    const timer = setTimeout(() => setDoneCount(doneCount + 1), 1100);
    return () => clearTimeout(timer);
  }, [steps, doneCount, isStopped, isFinished]);
  return (
    <HandOver
      title="What should the agent do?"
      placeholder="Find a cheaper supplier for our gloves"
      onAsk={async () => {
        await new Promise((done) => setTimeout(done, 1200));
        return {
          title: 'Here is the plan',
          promise: 'It orders nothing without you.',
          steps: [
            { id: '1', text: 'Read what we paid in the last year' },
            { id: '2', text: 'Ask three suppliers for a price' },
            { id: '3', text: 'Compare price, delivery and quality' },
          ],
        };
      }}
      onStart={setSteps}
      run={
        steps && {
          title: 'Cheaper gloves',
          steps: steps.map(({ id, text }) => ({ id, doing: text, done: text })),
          doneCount,
          state: isFinished ? 'finished' : isStopped ? 'stopped' : 'working',
          onStop: () => setStopped(true),
          onContinue: () => setStopped(false),
          onRunAgain: () => setDoneCount(0),
        }
      }
    />
  );
}
