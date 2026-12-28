import { useState } from 'react';
import { TagPicker, type Label } from '../ui/TagPicker';

export default function Example() {
  const [tags, setTags] = useState<Label[]>([
    { id: 'bug', label: 'Bug', tone: 'bad' },
    { id: 'billing', label: 'Billing', tone: 'you' },
    { id: 'sales', label: 'Sales', tone: 'ok' },
  ]);
  const [value, setValue] = useState(['bug']);
  return (
    <TagPicker
      look="inline"
      tags={tags}
      value={value}
      onChange={setValue}
      onCreate={(label) => {
        setTags((old) => [...old, { id: label, label }]);
        setValue((old) => [...old, label]);
      }}
    />
  );
}
