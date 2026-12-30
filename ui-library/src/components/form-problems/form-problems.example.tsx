import { useState, type FormEvent } from 'react';
import { Button } from '../../base/Controls';
import { FormProblems } from './FormProblems';
import { Select } from '../select/Select';
import { TextField } from '../text-field/TextField';

const terms = ['15', '30', '45'].map((days) => ({ value: days, label: `${days} days` }));

export default function Example() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('orders@harbor');
  const [days, setDays] = useState('');
  const [tries, setTries] = useState(0);
  const [isSent, setSent] = useState(false);
  const wrong = {
    ...(!name && { name: 'Enter the name of the supplier' }),
    ...(!/^\S+@\S+\.\S+$/.test(email) && { email: 'Add the end of the email, such as .com' }),
    ...(!days && { days: 'Choose when you pay' }),
  };
  const shown: Partial<Record<'name' | 'email' | 'days', string>> = tries ? wrong : {};
  const send = (event: FormEvent) => {
    event.preventDefault();
    setTries(tries + 1);
    setSent(Object.keys(wrong).length === 0);
  };
  return (
    <form noValidate onSubmit={send} style={{ display: 'grid', gap: 16, maxWidth: 440 }}>
      <FormProblems
        tries={tries}
        problems={Object.entries(shown).map(([field, text]) => ({ name: field, text }))}
      />
      <TextField
        name="name"
        label="Supplier"
        value={name}
        onChange={setName}
        problem={shown.name}
      />
      <TextField
        name="email"
        label="Email for orders"
        value={email}
        onChange={setEmail}
        problem={shown.email}
      />
      <Select
        name="days"
        label="Payment"
        value={days}
        onChange={setDays}
        options={terms}
        problem={shown.days}
      />
      <TextField optional label="Phone" value="" onChange={() => {}} />
      <div>
        <Button type="submit">Add supplier</Button>
      </div>
      {isSent && <p role="status">{name} is added.</p>}
    </form>
  );
}
