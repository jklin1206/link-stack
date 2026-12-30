'use client';
import { useState } from 'react';
import { AuthFrame, type AuthFrameProps } from '../../base/AuthFrame';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon } from '../../base/Controls';
import { PasswordField } from '../password-field/PasswordField';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './AcceptInviteScreen.css';

export type AcceptInviteScreenProps = AuthFrameProps & {
  /** Leave it out when the invite is used up, old or wrong. */
  invite?: {
    workspace: string;
    from: string;
    email: string;
    /** Such as "Editor". */
    role: string;
  };
  /** A person with an account joins with one press. A new one gives a name and a password. */
  hasAccount?: boolean;
  onAccept: (account: { name: string; password: string }) => void | Promise<void>;
  onDecline: () => void | Promise<void>;
};

export function AcceptInviteScreen({
  invite,
  hasAccount,
  onAccept,
  onDecline,
  ...frame
}: AcceptInviteScreenProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isTried, setTried] = useState(false);
  const [isDeclined, setDeclined] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const problem = failure('accept') ?? failure('decline');

  if (!invite || isDeclined) {
    return (
      <AuthFrame {...frame}>
        <h1>{isDeclined ? 'Invite declined' : 'This invite does not work'}</h1>
        <p className="part-auth-line">
          {isDeclined
            ? 'Nothing was shared. You can close this page.'
            : 'It may be used already, or too old. Ask for a new one.'}
        </p>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame {...frame}>
      <div className="part-invite-faces" aria-hidden="true">
        <Avatar name={invite.from} size="large" />
        <Icon name="arrowRight" />
        <Avatar name={invite.workspace} size="large" />
      </div>
      <h1>Join {invite.workspace}</h1>
      <p className="part-auth-line">
        {invite.from} invited <strong>{invite.email}</strong> as <strong>{invite.role}</strong>.
      </p>
      <form
        className="part-box"
        style={{ display: 'grid', gap: 16 }}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (hasAccount || (name.trim() && password.length >= 10)) {
            void run('accept', () => onAccept({ name, password }));
          }
        }}
      >
        {!hasAccount && (
          <>
            <TextField
              label="Your name"
              autoComplete="name"
              value={name}
              onChange={setName}
              problem={isTried && !name.trim() ? 'Type your name.' : undefined}
            />
            <PasswordField
              label="Password"
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
              rules={[{ text: 'At least 10 characters', met: password.length >= 10 }]}
              problem={isTried && password.length < 10 ? 'Use at least 10 characters.' : undefined}
            />
          </>
        )}
        {problem && (
          <div className="part-auth-bad" role="alert">
            <Icon name="warning" />
            {problem}
          </div>
        )}
        <Button type="submit" busy={isBusy('accept')}>
          Join {invite.workspace}
        </Button>
        <Button
          quiet
          busy={isBusy('decline')}
          onClick={() => run('decline', onDecline, () => setDeclined(true))}
        >
          Decline
        </Button>
      </form>
    </AuthFrame>
  );
}
