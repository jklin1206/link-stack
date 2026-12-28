import { useState } from 'react';
import { TextArea } from '../ui/TextArea';

export default function Example() {
  const [note, setNote] = useState('Ring the bell at dock 4.\nThe gate closes at 16:00.');
  return (
    <TextArea
      label="Note for the driver"
      value={note}
      onChange={setNote}
      maxLength={200}
      hint="The driver sees it on the day."
    />
  );
}
