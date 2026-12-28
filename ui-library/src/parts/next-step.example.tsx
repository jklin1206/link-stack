import { useState } from 'react';
import { NextStep } from '../ui/NextStep';

export default function Example() {
  const [isDone, setDone] = useState(false);
  return isDone ? (
    <NextStep
      tone="busy"
      title="The agent books the carrier"
      line="It tells you when it is done."
    />
  ) : (
    <NextStep
      title="Choose a carrier"
      line="Two of them can deliver by Jan 21."
      action={{ label: 'Choose', onPress: () => setDone(true) }}
    />
  );
}
