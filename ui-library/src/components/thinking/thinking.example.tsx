import { useEffect, useState } from 'react';
import { Thinking } from './Thinking';

const steps = ['Reading the order', 'Comparing 3 quotes', 'Writing the answer'];

export default function Example() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((now) => (now + 1) % steps.length), 2200);
    return () => clearInterval(timer);
  }, []);
  return <Thinking>{steps[at] ?? ''}</Thinking>;
}

export function Shine() {
  return <Thinking shine>Reading quote 12 of 40</Thinking>;
}
