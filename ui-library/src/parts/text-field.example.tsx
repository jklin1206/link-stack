import { useState } from 'react';
import { TextField } from '../ui/TextField';

export default function Example() {
  const [name, setName] = useState('Harbor Tooling');
  return <TextField label="Supplier name" value={name} onChange={setName} />;
}

export function Suggested() {
  const [name, setName] = useState('Flour order 18');
  return (
    <TextField
      suggested
      label="Order name"
      value={name}
      onChange={setName}
      hint="Type to replace it"
    />
  );
}

export function WithProblem() {
  const [email, setEmail] = useState('dana@harbor');
  const [isLeft, setLeft] = useState(true);
  const isWrong = isLeft && !/^\S+@\S+\.\S+$/.test(email);
  return (
    <TextField
      label="Email"
      type="email"
      icon="mail"
      value={email}
      onChange={setEmail}
      onBlur={() => setLeft(true)}
      problem={isWrong ? 'Add the end, such as .com' : undefined}
      hint="The order goes to this address."
    />
  );
}

export function WithUnit() {
  const [weight, setWeight] = useState('240');
  return (
    <TextField
      label="Weight"
      inputMode="decimal"
      suffix="kg"
      value={weight}
      onChange={setWeight}
      hint="With the pallet"
    />
  );
}

export function CannotBeChanged() {
  return <TextField disabled label="Account" value="Northline" onChange={() => {}} />;
}

export function OnlyToRead() {
  return (
    <TextField
      readOnly
      label="Account number"
      value="NL-20871"
      onChange={() => {}}
      hint="It comes from your bank"
    />
  );
}
