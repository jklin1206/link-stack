'use client';
import { useState, type ReactNode } from 'react';
import { AuthFrame, type AuthFrameProps } from '../../base/AuthFrame';
import { Button, Icon } from '../../base/Controls';
import { Divider } from '../divider/Divider';
import { PasswordField } from '../password-field/PasswordField';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';

export type SignUpScreenProps = AuthFrameProps & {
  title?: string;
  /** What they get, such as "14 days free. No card needed." */
  line?: string;
  onSignUp: (account: { name: string; email: string; password: string }) => void | Promise<void>;
  company?: { label: string; onPress: () => void | Promise<void> };
  onSignIn?: () => void;
  /** Under the button, such as links to the terms. */
  terms?: ReactNode;
  leastPassword?: number;
};

export function SignUpScreen({
  title = 'Create your account',
  line,
  onSignUp,
  company,
  onSignIn,
  terms,
  leastPassword = 10,
  ...frame
}: SignUpScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isTried, setTried] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isEmail = /^\S+@\S+\.\S+$/.test(email);
  const isLong = password.length >= leastPassword;
  const problem = failure('sign-up') ?? failure('company');
  return (
    <AuthFrame {...frame}>
      <h1>{title}</h1>
      {line && <p className="part-auth-line">{line}</p>}
      {company && (
        <>
          <Button quiet busy={isBusy('company')} onClick={() => run('company', company.onPress)}>
            {company.label}
          </Button>
          <Divider>or</Divider>
        </>
      )}
      <form
        className="part-box"
        style={{ display: 'grid', gap: 16 }}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (name.trim() && isEmail && isLong) {
            void run('sign-up', () => onSignUp({ name, email, password }));
          }
        }}
      >
        <TextField
          label="Your name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={setName}
          problem={isTried && !name.trim() ? 'Type your name.' : undefined}
        />
        <TextField
          label="Work email"
          type="email"
          name="email"
          autoComplete="username"
          value={email}
          onChange={setEmail}
          problem={isTried && !isEmail ? 'Type your full work email.' : undefined}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          rules={[{ text: `At least ${leastPassword} characters`, met: isLong }]}
          problem={isTried && !isLong ? `Use at least ${leastPassword} characters.` : undefined}
        />
        {problem && (
          <div className="part-auth-bad" role="alert">
            <Icon name="warning" />
            {problem}
          </div>
        )}
        <Button type="submit" busy={isBusy('sign-up')}>
          Create account
        </Button>
      </form>
      {terms && <p className="part-auth-link">{terms}</p>}
      {onSignIn && (
        <p className="part-auth-link">
          Have an account?{' '}
          <button type="button" onClick={onSignIn}>
            Sign in
          </button>
        </p>
      )}
    </AuthFrame>
  );
}
