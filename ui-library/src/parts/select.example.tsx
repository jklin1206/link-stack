import { useState } from 'react';
import { Select } from '../ui/Select';

export default function Example() {
  const [terms, setTerms] = useState('30');
  return (
    <Select
      label="Payment terms"
      value={terms}
      onChange={setTerms}
      options={[
        { value: '0', label: 'On delivery' },
        { value: '15', label: '15 days' },
        { value: '30', label: '30 days', line: 'What most suppliers offer' },
        { value: '60', label: '60 days', disabled: true },
      ]}
    />
  );
}

export function NothingChosen() {
  const [site, setSite] = useState<string>();
  return (
    <Select
      label="Site"
      icon="building"
      value={site}
      onChange={setSite}
      placeholder="Choose a site"
      options={['Dayton', 'Reno', 'Tulsa'].map((name) => ({ value: name, label: name }))}
    />
  );
}
