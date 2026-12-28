import { useState } from 'react';
import { CodeField } from '../ui/CodeField';

export default function Example() {
  const [code, setCode] = useState('');
  const [isWrong, setWrong] = useState(false);
  return (
    <CodeField
      label="Code from your email"
      value={code}
      onChange={(next) => {
        setCode(next);
        setWrong(false);
      }}
      onComplete={(full) => setWrong(full !== '123456')}
      problem={isWrong ? 'That code does not match. Try 123456.' : undefined}
      hint="It works for ten minutes."
    />
  );
}
