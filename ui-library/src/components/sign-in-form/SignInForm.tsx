'use client';
import { useState } from 'react';
import { Button, Icon } from '../../base/Controls';
import { Divider } from '../divider/Divider';
import { PasswordField } from '../password-field/PasswordField';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './SignInForm.css';

export type SignInFormProps = {
  title: string;
  onSignIn: (email: string, password: string) => void | Promise<void>;
  /** The company's own sign-in, such as "Continue with Northline". It comes first. */
  company?: { label: string; onPress: () => void | Promise<void> };
  onForgot?: (email: string) => void;
  /** Other ways in, under the main button, such as sample accounts to try the app with. */
  options?: { label: string; line?: string; onPress: () => void | Promise<void> }[];
};

export function SignInForm({ title, onSignIn, company, onForgot, options }: SignInFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isTried, setTried] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isEmail = /^\S+@\S+\.\S+$/.test(email);
  return (
    <form
      className="part-panel part-sign-in"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (isEmail && password) void run('sign-in', () => onSignIn(email, password));
      }}
    >
      <h1>{title}</h1>
      {company && (
        <>
          <Button quiet busy={isBusy('company')} onClick={() => run('company', company.onPress)}>
            {company.label}
          </Button>
          <Divider>or</Divider>
        </>
      )}
      <TextField
        label="Email"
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
        value={password}
        onChange={setPassword}
        problem={isTried && !password ? 'Type your password.' : undefined}
      />
      {(failure('sign-in') ?? failure('company') ?? failure('option')) && (
        <div className="part-sign-in-bad" role="alert">
          <Icon name="warning" />
          {failure('sign-in') ?? failure('company') ?? failure('option')}
        </div>
      )}
      <Button type="submit" busy={isBusy('sign-in')}>
        Sign in
      </Button>
      {onForgot && (
        <button type="button" className="part-forgot" onClick={() => onForgot(email)}>
          Forgot your password?
        </button>
      )}
      {options && options.length > 0 && (
        <>
          <Divider>or try it as</Divider>
          <div className="part-sign-in-options">
            {options.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-busy={isBusy('option') || undefined}
                onClick={() => run('option', option.onPress)}
              >
                <span>
                  <strong>{option.label}</strong>
                  {option.line && <span>{option.line}</span>}
                </span>
                <Icon name="arrowRight" />
              </button>
            ))}
          </div>
        </>
      )}
    </form>
  );
}
