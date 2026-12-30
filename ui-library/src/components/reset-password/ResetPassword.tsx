'use client';
import { useEffect, useState } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { PasswordField } from '../password-field/PasswordField';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import '../sign-in-form/SignInForm.css';
import './ResetPassword.css';

export type ResetPasswordProps = {
  /** `email` asks for the link. `password` is the page that the link opens. */
  start?: 'email' | 'password';
  /** Never says whether the account exists, so nobody can find out who has one. */
  onSend: (email: string) => void | Promise<void>;
  /** Throw `Failure` when the link is too old. */
  onSave: (password: string) => void | Promise<void>;
  /** Back to the sign-in, or into the app once it is saved. */
  onDone: () => void;
};

const waitS = 30;

export function ResetPassword({ start = 'email', onSend, onSave, onDone }: ResetPasswordProps) {
  const [step, setStep] = useState<'email' | 'sent' | 'password' | 'saved'>(start);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isTried, setTried] = useState(false);
  const [left, setLeft] = useState(0);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  useEffect(() => {
    if (left === 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const isEmail = /^\S+@\S+\.\S+$/.test(email);
  const rules = [
    { text: '12 letters or more', met: password.length >= 12 },
    { text: 'Not your email', met: password !== '' && password !== email },
  ];
  const send = () =>
    run(
      'send',
      () => onSend(email),
      () => {
        setStep('sent');
        setLeft(waitS);
      },
    );
  return (
    <form
      className="part-panel part-sign-in part-reset"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (step === 'email' && isEmail) void send();
        if (step === 'password' && rules.every(({ met }) => met))
          void run(
            'save',
            () => onSave(password),
            () => setStep('saved'),
          );
      }}
    >
      {step === 'email' && (
        <>
          <h1>Reset your password</h1>
          <p>You get an email with a link.</p>
          <TextField
            label="Email"
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={setEmail}
            problem={isTried && !isEmail ? 'Type your full work email.' : failure('send')}
          />
          <Button type="submit" busy={isBusy('send')}>
            Send link
          </Button>
        </>
      )}
      {step === 'sent' && (
        <>
          <Icon name="mail" />
          <h1>Check your email</h1>
          <p role="status">
            If {email} has an account, a link is on its way. It works for 30 minutes. Look in spam
            too.
          </p>
          <Status problem={failure('send')}>{null}</Status>
          <Button quiet disabled={left > 0} busy={isBusy('send')} onClick={send}>
            {left > 0 ? `Send again in ${left} s` : 'Send again'}
          </Button>
        </>
      )}
      {step === 'password' && (
        <>
          <h1>Choose a new password</h1>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            rules={rules}
            problem={
              isTried && !rules.every(({ met }) => met)
                ? 'It does not fit the rules yet.'
                : failure('save')
            }
          />
          <Button type="submit" busy={isBusy('save')}>
            Save password
          </Button>
        </>
      )}
      {step === 'saved' && (
        <>
          <Icon name="check" />
          <h1>Your password is new</h1>
          <p role="status">Every other device is signed out.</p>
          <Button onClick={onDone}>Go to the app</Button>
        </>
      )}
      {step !== 'saved' && (
        <button type="button" className="part-forgot" onClick={onDone}>
          Back to sign in
        </button>
      )}
    </form>
  );
}
