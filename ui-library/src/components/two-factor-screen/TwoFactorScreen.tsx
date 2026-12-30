'use client';
import { useState, type ReactNode } from 'react';
import { AuthFrame, type AuthFrameProps } from '../../base/AuthFrame';
import { Checkbox } from '../checkbox/Checkbox';
import { CodeField } from '../code-field/CodeField';
import { Button } from '../../base/Controls';
import { CopyButton } from '../copy-button/CopyButton';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './TwoFactorScreen.css';

export type TwoFactorScreenProps = AuthFrameProps &
  (
    | {
        step: 'set-up';
        /** The picture the authenticator app scans, made by the app. */
        picture: ReactNode;
        /** The same secret as text, for typing. */
        secret: string;
        /** Turns it on and gives the recovery codes. Throw a `Failure` for a wrong code. */
        onVerify: (code: string) => Promise<string[]>;
        onDone: () => void;
        onCancel?: () => void;
      }
    | {
        step: 'sign-in';
        /** `recovery` says which kind the person typed. */
        onVerify: (code: string, recovery: boolean) => void | Promise<void>;
        onCancel?: () => void;
      }
  );

export function TwoFactorScreen(props: TwoFactorScreenProps) {
  const [code, setCode] = useState('');
  const [isRecovery, setRecovery] = useState(false);
  const [recovery, setRecoveryCode] = useState('');
  const [codes, setCodes] = useState<string[]>();
  const [isSaved, setSaved] = useState(false);
  const [isShort, setShort] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const { brand, side, help } = props;

  const verify = (value: string) => {
    if (isRecovery ? !value.trim() : value.length < 6) return setShort(true);
    void run('verify', async () => {
      if (props.step === 'set-up') setCodes(await props.onVerify(value));
      else await props.onVerify(value.trim(), isRecovery);
    });
  };
  const digits = (
    <CodeField
      label="Code from the app"
      value={code}
      onChange={(next) => {
        setCode(next);
        setShort(false);
      }}
      onComplete={verify}
      problem={failure('verify') ?? (isShort ? 'Type all 6 digits.' : undefined)}
    />
  );

  return (
    <AuthFrame {...{ brand, side, help }}>
      {codes && props.step === 'set-up' ? (
        <>
          <h1>Save your recovery codes</h1>
          <p className="part-auth-line">
            Each one signs you in once if you lose your phone. They are not shown again.
          </p>
          <ul className="part-two-codes" aria-label="Recovery codes">
            {codes.map((each) => (
              <li key={each}>{each}</li>
            ))}
          </ul>
          <div className="part-two-row">
            <CopyButton text={codes.join('\n')} label="Copy codes" />
            <a
              download="recovery-codes.txt"
              href={`data:text/plain,${encodeURIComponent(codes.join('\n'))}`}
            >
              Download
            </a>
          </div>
          <Checkbox label="I saved these codes" checked={isSaved} onChange={setSaved} />
          <Button reason={isSaved ? undefined : 'Save the codes first'} onClick={props.onDone}>
            Done
          </Button>
        </>
      ) : (
        <form
          className="part-box"
          style={{ display: 'grid', gap: 16 }}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            verify(isRecovery ? recovery : code);
          }}
        >
          {props.step === 'set-up' ? (
            <>
              <h1>Set up two-step sign-in</h1>
              <p className="part-auth-line">
                Scan this with an authenticator app, then type the code it shows.
              </p>
              <div className="part-two-picture">{props.picture}</div>
              <div className="part-two-secret">
                <span>
                  Cannot scan? Type this key: <code>{props.secret}</code>
                </span>
                <CopyButton text={props.secret} />
              </div>
              {digits}
            </>
          ) : (
            <>
              <h1>{isRecovery ? 'Use a recovery code' : 'Enter your code'}</h1>
              <p className="part-auth-line">
                {isRecovery
                  ? 'Type one of the codes you saved. It works once.'
                  : 'Open your authenticator app and type the 6 digits.'}
              </p>
              {isRecovery ? (
                <TextField
                  label="Recovery code"
                  autoComplete="off"
                  value={recovery}
                  onChange={(next) => {
                    setRecoveryCode(next);
                    setShort(false);
                  }}
                  problem={failure('verify') ?? (isShort ? 'Type a recovery code.' : undefined)}
                />
              ) : (
                digits
              )}
            </>
          )}
          <Button type="submit" busy={isBusy('verify')}>
            {props.step === 'set-up' ? 'Turn on' : 'Sign in'}
          </Button>
          {props.step === 'sign-in' && (
            <button
              type="button"
              className="part-auth-link"
              onClick={() => {
                setRecovery(!isRecovery);
                setShort(false);
              }}
            >
              {isRecovery ? 'Use the authenticator app' : 'Use a recovery code'}
            </button>
          )}
          {props.onCancel && (
            <Button quiet onClick={props.onCancel}>
              Cancel
            </Button>
          )}
        </form>
      )}
    </AuthFrame>
  );
}
