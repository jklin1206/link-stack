'use client';
import { useState } from 'react';
import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import { Button } from '../../base/Controls';
import { CopyButton } from '../copy-button/CopyButton';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './AccessKeys.css';

export type AccessKeysProps = {
  keys: {
    id: string;
    name: string;
    /** The last four letters. Never send the whole key again. */
    end: string;
    /** When it was made and last used, such as "Used today". */
    line: string;
  }[];
  /** Makes the key and gives it back. It shows this one time. */
  onMake: (name: string) => Promise<string>;
  onRevoke: (id: string) => void | Promise<void>;
};

export function AccessKeys({ keys, onMake, onRevoke }: AccessKeysProps) {
  const [name, setName] = useState('');
  const [made, setMade] = useState<{ name: string; secret: string }>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <section className="part-panel part-keys" aria-label="Keys">
      {made ? (
        <div className="part-made" role="group" aria-label={`The key ${made.name}`}>
          <strong role="status">Copy {made.name} now. It never shows again.</strong>
          <div>
            <code>{made.secret}</code>
            <CopyButton text={made.secret} label="Copy key" />
          </div>
          <Button quiet onClick={() => setMade(undefined)}>
            It is in a safe place
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const asked = name.trim();
            if (!asked) return;
            void run('make', async () => {
              setMade({ name: asked, secret: await onMake(asked) });
              setName('');
            });
          }}
        >
          <TextField
            label="Name of a new key"
            placeholder="Where you use it"
            value={name}
            onChange={setName}
            problem={failure('make')}
          />
          <Button type="submit" busy={isBusy('make')} disabled={!name.trim()}>
            Make key
          </Button>
        </form>
      )}
      <ul aria-label="Keys in use">
        {keys.map((key) => (
          <li key={key.id}>
            <span>
              <strong>{key.name}</strong>
              <span>{key.line}</span>
            </span>
            <code>…{key.end}</code>
            <ConfirmDialog
              danger
              title={`Revoke ${key.name}?`}
              line="Everything that uses this key stops at once. This cannot be undone."
              action="Revoke"
              onConfirm={() => onRevoke(key.id)}
              trigger={
                <Button quiet aria-label={`Revoke ${key.name}`}>
                  Revoke
                </Button>
              }
            />
          </li>
        ))}
        {keys.length === 0 && <li className="part-none">No keys yet.</li>}
      </ul>
    </section>
  );
}
