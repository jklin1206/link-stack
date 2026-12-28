import { useState } from 'react';
import { AskSelection } from '../ui/AskSelection';

export default function Example() {
  const [asked, setAsked] = useState('');
  return (
    <AskSelection
      shortcuts={['Explain', 'Is this normal?']}
      onAsk={(question, selected) => setAsked(`${question} “${selected}”`)}
    >
      <p>
        Choose some words here. Payment is due within thirty days of receipt. A late payment costs
        1.5% for each month.
      </p>
      <p>{asked || 'The seller keeps the goods until they are paid in full.'}</p>
    </AskSelection>
  );
}
