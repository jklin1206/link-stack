import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Select } from '../select/Select';
import { SettingsRows } from './SettingsRows';

export default function Example() {
  const [limit, setLimit] = useState('500');
  return (
    <SettingsRows
      title="Agent"
      line="What it may do without asking."
      rows={[
        {
          id: 'limit',
          name: 'Order without asking',
          line: 'Above this it waits for you.',
          control: (
            <Select
              hideLabel
              label="Order without asking"
              value={limit}
              onChange={setLimit}
              options={[
                { value: '0', label: 'Never' },
                { value: '500', label: 'Up to $500' },
                { value: '2000', label: 'Up to $2,000' },
              ]}
            />
          ),
        },
        {
          id: 'memory',
          name: 'What it remembers',
          line: '12 facts about your suppliers.',
          control: <Button quiet>Open</Button>,
        },
      ]}
    />
  );
}
