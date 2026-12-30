import { SignInScreen } from './SignInScreen';
import { Failure } from '../../base/useTasks';

export default function Example() {
  return (
    <SignInScreen
      brand="Harbor Tooling"
      title="Sign in"
      company={{ label: 'Continue with your company', onPress: () => {} }}
      onSignIn={async () => {
        await new Promise((done) => setTimeout(done, 700));
        throw new Failure('That email and password do not match.');
      }}
      onForgot={() => {}}
      help="No account yet? Ask Dana Reyes."
    />
  );
}

export function WithSidePanelAndSamples() {
  return (
    <SignInScreen
      brand="Meridian Billing"
      title="Sign in"
      onSignIn={() => {}}
      options={[
        { label: 'Dana Reyes', line: 'Owner of a design studio', onPress: () => {} },
        { label: 'Sam Okafor', line: 'Bookkeeper, read and record', onPress: () => {} },
      ]}
      side={
        <>
          <strong style={{ fontSize: 24, lineHeight: '32px' }}>
            Invoices that get paid without chasing.
          </strong>
          <p>Send, remind and see what is owed, in one place.</p>
        </>
      }
    />
  );
}
