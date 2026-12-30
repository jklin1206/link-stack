import { useState } from 'react';
import { Button, Icon } from '../../base/Controls';
import { SourceFlow } from './SourceFlow';

export default function Example() {
  const [isReading, setReading] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start', width: '100%' }}>
      <SourceFlow
        label="What feeds Orders"
        to={{ name: 'Orders', logo: <Icon name="package" /> }}
        sources={[
          {
            id: 'mail',
            name: 'Company mail',
            logo: <Icon name="mail" />,
            state: isReading ? 'working' : 'on',
            note: isReading ? 'Reading 12 of 40' : 'Read 1 minute ago',
          },
          {
            id: 'books',
            name: 'Accounting',
            logo: <Icon name="card" />,
            state: 'on',
            note: 'Read 4 minutes ago',
          },
          {
            id: 'sheets',
            name: 'Price lists',
            logo: <Icon name="table" />,
            state: 'broken',
            note: 'Password changed',
          },
        ]}
      />
      <Button quiet onClick={() => setReading(!isReading)}>
        {isReading ? 'Stop reading' : 'Read the mail'}
      </Button>
    </div>
  );
}
