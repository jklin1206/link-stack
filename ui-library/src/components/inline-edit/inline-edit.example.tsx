import { useState } from 'react';
import { InlineEdit } from './InlineEdit';
import { Failure } from '../../base/useTasks';

export default function Example() {
  const [name, setName] = useState('Spring tooling order');
  return <InlineEdit label="Order name" value={name} onSave={setName} />;
}

export function Empty() {
  const [note, setNote] = useState('');
  return <InlineEdit label="Note" value={note} onSave={setNote} placeholder="Add a note" />;
}

export function CannotBeSaved() {
  const [bed, setBed] = useState('Herb bed');
  return (
    <InlineEdit
      label="Bed name"
      value={bed}
      onSave={async (next) => {
        await new Promise((done) => setTimeout(done, 300));
        if (next === 'Rose bed') throw new Failure('That name is taken.');
        setBed(next);
      }}
    />
  );
}
