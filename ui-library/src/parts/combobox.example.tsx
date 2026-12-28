import { useState } from 'react';
import { Combobox } from '../ui/Combobox';

const suppliers = [
  { value: 'harbor', label: 'Harbor Tooling', line: 'Dayton, Ohio' },
  { value: 'kestrel', label: 'Kestrel Supply', line: 'Reno, Nevada' },
  { value: 'hallam', label: 'Hallam Industrial', line: 'Tulsa, Oklahoma' },
  { value: 'northline', label: 'Northline Safety', line: 'Boise, Idaho' },
  { value: 'pike', label: 'Pike & Sons', line: 'Akron, Ohio' },
];

export default function Example() {
  const [supplier, setSupplier] = useState<string | undefined>('kestrel');
  return (
    <Combobox
      label="Supplier"
      options={suppliers}
      value={supplier}
      onChange={setSupplier}
      placeholder="Type a name"
      empty="No supplier has that name."
    />
  );
}
