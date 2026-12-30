import { useState } from 'react';
import { Button } from '../../base/Controls';
import { isPhone, PhoneField } from './PhoneField';

export default function Example() {
  const [phone, setPhone] = useState('+12125550123');
  const [problem, setProblem] = useState<string>();
  const [saved, setSaved] = useState('');
  return (
    <form
      style={{ display: 'grid', gap: 16, justifyItems: 'start' }}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const isRight = isPhone(phone);
        setProblem(isRight ? undefined : 'The number is too short or too long for this country.');
        setSaved(isRight ? phone : '');
      }}
    >
      <PhoneField
        label="Phone of the skipper"
        value={phone}
        onChange={(next) => {
          setPhone(next);
          setProblem(undefined);
          setSaved('');
        }}
        hint="The harbor texts it when the lock opens."
        problem={problem}
      />
      <Button type="submit">Save number</Button>
      <span role="status">{saved && `Saved ${saved}`}</span>
    </form>
  );
}
