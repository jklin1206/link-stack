import { useState } from 'react';
import { PasswordField } from '../ui/PasswordField';

export default function Example() {
  const [password, setPassword] = useState('bright-harbor');
  return <PasswordField label="Password" value={password} onChange={setPassword} />;
}

export function NewPassword() {
  const [password, setPassword] = useState('harbor');
  return (
    <PasswordField
      label="New password"
      autoComplete="new-password"
      value={password}
      onChange={setPassword}
      rules={[
        { text: '12 characters', met: password.length >= 12 },
        { text: 'A number', met: /\d/.test(password) },
      ]}
    />
  );
}
