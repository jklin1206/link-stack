import { useEffect, useState } from 'react';
import { FixProblem } from '../ui/FixProblem';

const steps = [
  { id: 'price', doing: 'Adding the prices', done: 'Added the prices', result: '3 lines' },
  { id: 'check', doing: 'Checking the total', done: 'Checked the total', result: '$1,884' },
  { id: 'send', doing: 'Sending the order', done: 'Sent the order' },
];
const prices: Record<string, string[]> = {
  last: ['$38.00', '$12.50', '$4.10'],
  list: ['$41.00', '$12.90', '$4.10'],
};

export default function Example() {
  const [doneCount, setDoneCount] = useState<number>();
  useEffect(() => {
    if (doneCount === undefined || doneCount === steps.length) return;
    const timer = setTimeout(() => setDoneCount(doneCount + 1), 900);
    return () => clearTimeout(timer);
  }, [doneCount]);
  return (
    <FixProblem
      title="3 lines have no price"
      line="The agent stopped before it sent Order 4021."
      question={{
        question: 'Which prices should it use?',
        options: [
          { id: 'last', label: 'The last order', leadsTo: 'Prices from Dec 3' },
          { id: 'list', label: 'The new price list', leadsTo: 'Prices from Jan 1, $18 more' },
        ],
      }}
      changesFor={(answer) =>
        ['End mill', 'Drill', 'Collet'].map((field, at) => ({
          id: field,
          field,
          to: prices[answer]?.[at] ?? '',
        }))
      }
      onApply={() => {}}
      onUndo={() => {}}
      onContinue={() => setDoneCount(0)}
      run={{
        title: 'Order 4021',
        steps,
        doneCount: doneCount ?? 0,
        finished: doneCount === steps.length,
      }}
    />
  );
}
