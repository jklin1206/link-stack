import { useState } from 'react';
import { Button } from '../../base/Controls';
import { CardField, checkCard, emptyCard, type CardProblems } from './CardField';

export default function Example() {
  const [card, setCard] = useState(emptyCard);
  const [problems, setProblems] = useState<CardProblems>();
  const [isDone, setDone] = useState(false);
  return (
    <form
      className="part-box"
      style={{ display: 'grid', gap: 12, width: '100%' }}
      onSubmit={(event) => {
        event.preventDefault();
        const found = checkCard(card);
        setProblems(found);
        setDone(Object.keys(found).length === 0);
      }}
    >
      <CardField
        value={card}
        onChange={(next) => {
          setCard(next);
          setProblems(undefined);
          setDone(false);
        }}
        problems={problems}
      />
      <Button type="submit">Save card</Button>
      <span role="status">{isDone ? 'The card is fine.' : ''}</span>
    </form>
  );
}
