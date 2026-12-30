import { useState } from 'react';
import { Switch } from './Switch';
import { Failure } from '../../base/useTasks';

export default function Example() {
  const [isOn, setOn] = useState(true);
  return (
    <Switch
      label="Email me about late orders"
      line="At most once a day"
      checked={isOn}
      onChange={setOn}
    />
  );
}

export function WhenTheSaveFails() {
  const [isOn] = useState(false);
  return (
    <Switch
      label="Share with the supplier"
      checked={isOn}
      onChange={async () => {
        await new Promise((done) => setTimeout(done, 500));
        throw new Failure('Only an owner can share this.');
      }}
    />
  );
}
