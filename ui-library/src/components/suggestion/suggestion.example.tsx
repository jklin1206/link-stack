import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Suggestion } from './Suggestion';

export default function Example() {
  const [isDone, setDone] = useState(false);
  const [isGone, setGone] = useState(false);
  if (isGone) {
    return (
      <Button quiet onClick={() => setGone(false)}>
        Bring it back
      </Button>
    );
  }
  return (
    <Suggestion
      text="Order gloves every second Monday."
      why="You did this for the last 4 months."
      acceptLabel="Set it up"
      accepted={isDone}
      onAccept={() => setDone(true)}
      onUndo={() => setDone(false)}
      onDismiss={() => setGone(true)}
    />
  );
}
