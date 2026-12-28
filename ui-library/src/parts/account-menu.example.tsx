import { useState } from 'react';
import { AccountMenu } from '../ui/AccountMenu';

export default function Example() {
  const [current, setCurrent] = useState('harbor');
  return (
    <div style={{ width: 218 }}>
      <AccountMenu
        person={{ name: 'Dana Reyes' }}
        workspaces={[
          { id: 'harbor', name: 'Harbor Tooling' },
          { id: 'kestrel', name: 'Kestrel Supply' },
        ]}
        current={current}
        onSwitch={setCurrent}
        items={[{ label: 'Your settings', icon: 'settings', onPress: () => {} }]}
        onSignOut={() => {}}
      />
    </div>
  );
}
