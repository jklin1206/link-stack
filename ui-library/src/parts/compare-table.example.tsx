import { useState } from 'react';
import { CompareTable } from '../ui/CompareTable';

export default function Example() {
  const [chosen, setChosen] = useState<string>();
  return (
    <CompareTable
      label="Quotes for end mills"
      chosen={chosen}
      onChoose={setChosen}
      choices={[
        { id: 'harbor', name: 'Harbor' },
        { id: 'kestrel', name: 'Kestrel', best: true },
        { id: 'hallam', name: 'Hallam' },
      ]}
      rows={[
        {
          name: 'Price',
          values: { harbor: '$1,520', kestrel: '$1,484', hallam: '$1,610' },
          best: ['kestrel'],
        },
        {
          name: 'Arrives',
          values: { harbor: 'Jan 25', kestrel: 'Jan 19', hallam: 'Jan 18' },
          best: ['hallam'],
        },
        { name: 'On time', values: { harbor: '71%', kestrel: '96%' }, best: ['kestrel'] },
      ]}
    />
  );
}
