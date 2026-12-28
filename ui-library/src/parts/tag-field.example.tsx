import { useState } from 'react';
import { TagField } from '../ui/TagField';

export default function Example() {
  const [emails, setEmails] = useState(['dana@example.com', 'lee@example.com']);
  return (
    <TagField
      label="Send a copy to"
      values={emails}
      onChange={setEmails}
      placeholder="name@company.com"
      check={(value) => (value.includes('@') ? undefined : `“${value}” is not an email.`)}
      hint="Press Enter after each one."
    />
  );
}
