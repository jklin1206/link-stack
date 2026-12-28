import { SignUpScreen } from '../ui/SignUpScreen';

export default function Example() {
  return (
    <SignUpScreen
      brand="Meridian Billing"
      line="14 days free. No card needed."
      onSignUp={() => new Promise<void>((done) => setTimeout(done, 600))}
      company={{ label: 'Continue with your company', onPress: () => {} }}
      onSignIn={() => {}}
    />
  );
}
