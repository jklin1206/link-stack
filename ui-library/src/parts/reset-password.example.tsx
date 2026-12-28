import { ResetPassword } from '../ui/ResetPassword';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));

export default function Example() {
  return <ResetPassword onSend={wait} onSave={wait} onDone={() => {}} />;
}

export function FromTheLink() {
  return <ResetPassword start="password" onSend={wait} onSave={wait} onDone={() => {}} />;
}
