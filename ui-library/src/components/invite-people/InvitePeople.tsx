'use client';
import { useState } from 'react';
import { Button, Status } from '../../base/Controls';
import { Select, type SelectOption } from '../select/Select';
import { TagField } from '../tag-field/TagField';
import { useTasks } from '../../base/useTasks';
import './InvitePeople.css';

export type InvitePeopleProps = {
  roles: SelectOption[];
  /** The role at the start. Take the one with the least rights. */
  defaultRole: string;
  onInvite: (emails: string[], role: string) => void | Promise<void>;
};

const checkEmail = (value: string) =>
  /^\S+@\S+\.\S+$/.test(value) ? undefined : `“${value}” is not a full email.`;

const people = (count: number) => (count === 1 ? '1 person' : `${count} people`);

export function InvitePeople({ roles, defaultRole, onInvite }: InvitePeopleProps) {
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState(defaultRole);
  const [sent, setSent] = useState('');
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <div className="part-panel part-invite">
      <TagField
        label="Invite people"
        placeholder="name@company.com"
        values={emails}
        onChange={(next) => {
          setEmails(next);
          setSent('');
        }}
        check={checkEmail}
      />
      <Select label="Role" options={roles} value={role} onChange={setRole} />
      <div className="part-foot">
        <Status problem={failure('invite')}>{sent}</Status>
        <Button
          once
          disabled={!emails.length}
          busy={isBusy('invite')}
          onClick={() =>
            run(
              'invite',
              () => onInvite(emails, role),
              () => {
                setSent(`Sent to ${people(emails.length)}.`);
                setEmails((now) => now.filter((email) => !emails.includes(email)));
              },
            )
          }
        >
          {emails.length ? `Invite ${people(emails.length)}` : 'Invite'}
        </Button>
      </div>
    </div>
  );
}
