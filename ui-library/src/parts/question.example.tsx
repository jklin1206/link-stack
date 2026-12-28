import { useState } from 'react';
import { Question } from '../ui/Question';

export default function Example() {
  const [answer, setAnswer] = useState<string>();

  return (
    <Question
      question="The cheaper set arrives after January 2. Can the conveyor wait?"
      options={[
        {
          id: 'fast',
          label: 'It must arrive in time',
          leadsTo: 'Voltra, $652',
          outcome: 'Ordering from Voltra, $652',
        },
        {
          id: 'cheap',
          label: 'It can wait for the cheaper one',
          leadsTo: 'Hallam, $596',
          outcome: 'Ordering from Hallam, $596',
        },
      ]}
      answer={answer}
      onAnswer={setAnswer}
      onChange={() => setAnswer(undefined)}
    />
  );
}
