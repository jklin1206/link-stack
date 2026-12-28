import { useState } from 'react';
import { SearchField } from '../ui/SearchField';

const orders = ['Carbide end mills', 'Nitrile gloves', 'Coolant, 20 L', 'Pallet wrap'];

export default function Example() {
  const [text, setText] = useState('');
  const found = orders.filter((order) => order.toLowerCase().includes(text.toLowerCase()));
  return (
    <div style={{ width: '100%' }}>
      <SearchField
        placeholder="Search orders"
        value={text}
        onChange={setText}
        count={found.length}
      />
      <ul style={{ margin: '14px 0 0', paddingLeft: 12, listStyle: 'none', lineHeight: 2 }}>
        {found.map((order) => (
          <li key={order}>{order}</li>
        ))}
      </ul>
    </div>
  );
}
