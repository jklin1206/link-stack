import { SignInForm } from '../ui/SignInForm';
import { Failure } from '../ui/useTasks';

export default function Example() {
  return (
    <SignInForm
      title="Sign in"
      onSignIn={async () => {
        await new Promise((done) => setTimeout(done, 700));
        throw new Failure('That email and password do not match.');
      }}
      onForgot={() => {}}
    />
  );
}
