import { useState } from 'react';
import { Button } from '../ui/Controls';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';
import { Failure } from '../ui/useTasks';

export default function Example() {
  const [name, setName] = useState('');
  const [saved, setSaved] = useState('Spring tooling');
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <span>{saved}</span>
      <Dialog
        trigger={<Button>New list</Button>}
        title="Name the list"
        line="Your team sees this name."
        action={{
          label: 'Create list',
          disabled: !name.trim(),
          onPress: async () => {
            await new Promise((done) => setTimeout(done, 500));
            if (name.trim() === saved) throw new Failure('That name is taken.');
            setSaved(name.trim());
            setName('');
          },
        }}
      >
        <TextField label="Name" value={name} onChange={setName} placeholder="Winter gloves" />
      </Dialog>
    </div>
  );
}
