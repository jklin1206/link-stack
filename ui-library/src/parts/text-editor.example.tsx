import { useState } from 'react';
import { TextEditor } from '../ui/TextEditor';

export default function Example() {
  const [text, setText] = useState(
    '## Repeating visits\n\nSet a check once, and the **next one books itself**.\n\n- Weekly, monthly or yearly\n- Move one visit without moving the rest\n',
  );
  return (
    <TextEditor
      label="Announcement"
      value={text}
      onChange={setText}
      onImage={async (file) => URL.createObjectURL(file)}
      preview={(markdown) => <div style={{ whiteSpace: 'pre-wrap' }}>{markdown}</div>}
      hint="Markdown works. Drop or paste a picture."
    />
  );
}
