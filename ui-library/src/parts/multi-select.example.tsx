import { useState } from 'react';
import { MultiSelect } from '../ui/MultiSelect';

const sites = ['Akron', 'Boise', 'Dayton', 'Reno', 'Tulsa'].map((name) => ({
  value: name.toLowerCase(),
  label: name,
}));

export default function Example() {
  const [values, setValues] = useState(['dayton', 'reno']);
  return (
    <MultiSelect
      label="Sites"
      options={sites}
      values={values}
      onChange={setValues}
      placeholder="Choose sites"
      hint="The agent checks stock at these."
    />
  );
}
