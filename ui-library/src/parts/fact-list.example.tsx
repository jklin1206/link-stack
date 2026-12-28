import { useState } from 'react';
import { FactList } from '../ui/FactList';

export default function Example() {
  const [name, setName] = useState('Fern & Co');
  const [source, setSource] = useState('Referral');
  const [close, setClose] = useState('2027-02-26');
  return (
    <FactList
      facts={[
        { id: 'name', label: 'Company', value: name, onSave: setName },
        {
          id: 'source',
          label: 'Source',
          value: source,
          kind: 'choice',
          options: ['Referral', 'Website', 'Event', 'Cold call'],
          onSave: setSource,
        },
        { id: 'close', label: 'Close date', value: close, kind: 'date', onSave: setClose },
        {
          id: 'email',
          label: 'Email',
          value: 'orders@fern.example',
          href: 'mailto:orders@fern.example',
          copy: true,
        },
        { id: 'phone', label: 'Phone', value: '' },
      ]}
    />
  );
}
