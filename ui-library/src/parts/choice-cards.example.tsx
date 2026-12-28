import { useState } from 'react';
import { ChoiceCards } from '../ui/ChoiceCards';

export default function Example() {
  const [mode, setMode] = useState('ask');
  return (
    <ChoiceCards
      label="When the agent finds a cheaper supplier"
      value={mode}
      onChange={setMode}
      options={[
        { value: 'ask', label: 'Ask me first', line: 'It waits for your answer.' },
        { value: 'small', label: 'Switch small orders', line: 'Under $500, and it tells you.' },
        { value: 'all', label: 'Always switch', line: 'You can undo each one.' },
      ]}
    />
  );
}
