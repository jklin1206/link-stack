import { useState } from 'react';
import { NumberField } from '../number-field/NumberField';
import { SaveBar } from './SaveBar';
import { TextField } from '../text-field/TextField';

const start = { name: 'Harbor Tooling', city: 'Dayton', days: 30 as number | null };

export default function Example() {
  const [saved, setSaved] = useState(start);
  const [draft, setDraft] = useState({ ...start, city: 'Toledo' });
  const keys = Object.keys(saved) as (keyof typeof saved)[];
  const save = async () => {
    await new Promise((done) => setTimeout(done, 500));
    setSaved(draft);
  };
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 440 }}>
      <TextField
        label="Name"
        value={draft.name}
        onChange={(name) => setDraft({ ...draft, name })}
      />
      <TextField
        label="City"
        value={draft.city}
        onChange={(city) => setDraft({ ...draft, city })}
      />
      <NumberField
        label="Pays after"
        min={0}
        max={90}
        value={draft.days}
        onChange={(days) => setDraft({ ...draft, days })}
        hint="In days, up to 90"
      />
      <SaveBar
        count={keys.filter((key) => saved[key] !== draft[key]).length}
        onSave={save}
        onDiscard={() => setDraft(saved)}
      />
    </div>
  );
}
