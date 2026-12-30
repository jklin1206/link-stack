import { VerifyEmailScreen } from './VerifyEmailScreen';
import { Failure } from '../../base/useTasks';

export default function Example() {
  return (
    <VerifyEmailScreen
      brand="Meridian Billing"
      email="dana@meridian.example"
      wait={5}
      onVerify={async (code) => {
        await new Promise((done) => setTimeout(done, 500));
        if (code !== '421907') throw new Failure('That code is wrong or too old.');
      }}
      onResend={() => {}}
      onChangeEmail={() => {}}
    />
  );
}
