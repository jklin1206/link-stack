'use client';
import { useEffect, useState } from 'react';
import { AuthFrame, type AuthFrameProps } from '../../base/AuthFrame';
import { CodeField } from '../code-field/CodeField';
import { Button } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';

export type VerifyEmailScreenProps = AuthFrameProps & {
  /** Where the code went. */
  email: string;
  /** Throw a `Failure` for a wrong or old code. */
  onVerify: (code: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  onChangeEmail?: () => void;
  /** Seconds before a new code can be asked for. */
  wait?: number;
};

export function VerifyEmailScreen({
  email,
  onVerify,
  onResend,
  onChangeEmail,
  wait = 30,
  ...frame
}: VerifyEmailScreenProps) {
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(wait);
  const [isShort, setShort] = useState(false);
  const [isSent, setSent] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  const verify = (value: string) => {
    if (value.length < 6) return setShort(true);
    setSent(false);
    void run('verify', () => onVerify(value));
  };
  return (
    <AuthFrame {...frame}>
      <h1>Check your email</h1>
      <p className="part-auth-line">
        Type the 6 digits sent to <strong>{email}</strong>.
      </p>
      <form
        className="part-box"
        style={{ display: 'grid', gap: 16 }}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          verify(code);
        }}
      >
        <CodeField
          label="Code"
          hideLabel
          value={code}
          onChange={(next) => {
            setCode(next);
            setShort(false);
          }}
          onComplete={verify}
          problem={failure('verify') ?? (isShort ? 'Type all 6 digits.' : undefined)}
        />
        <Button type="submit" busy={isBusy('verify')}>
          Verify email
        </Button>
      </form>
      <p className="part-auth-link" role="status">
        {failure('resend') ?? (isSent ? 'A new code is on its way. ' : 'No email? ')}
        {left > 0 ? (
          `Send again in ${left} s`
        ) : (
          <button
            type="button"
            onClick={() =>
              run('resend', onResend, () => {
                setSent(true);
                setLeft(wait);
                setCode('');
              })
            }
          >
            Send a new code
          </button>
        )}
      </p>
      {onChangeEmail && (
        <Button quiet onClick={onChangeEmail}>
          Use another email
        </Button>
      )}
    </AuthFrame>
  );
}
