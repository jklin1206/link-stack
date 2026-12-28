import { useState } from 'react';
import { FileDrop } from '../ui/FileDrop';

export default function Example() {
  const [name, setName] = useState('');
  return (
    <FileDrop
      label={name || 'Drop the price list here'}
      hint={name ? 'Ready to read.' : 'CSV or Excel, up to 10 MB'}
      accept={['.csv', '.xlsx']}
      onFiles={([file]) => setName(file?.name ?? '')}
    />
  );
}
