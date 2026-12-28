import { useState } from 'react';
import { LineItems, type LineItem } from '../ui/LineItems';

const start: LineItem[] = [
  { id: '1', name: 'End mills, 10 mm', count: 40, price: 38 },
  { id: '2', name: 'Winter gloves', count: 12, price: 9.5 },
];

export default function Example() {
  const [items, setItems] = useState(start);
  const sum = items.reduce((all, { count, price }) => all + (count ?? 0) * (price ?? 0), 0);
  const tax = Math.round(sum * 7) / 100;
  return (
    <LineItems
      items={items}
      onChange={setItems}
      onNew={() => ({
        id: String(Math.max(0, ...items.map(({ id }) => Number(id))) + 1),
        name: '',
        count: 1,
        price: null,
      })}
      sums={[
        { name: 'Tax, 7%', amount: tax },
        { name: 'Total', amount: sum + tax },
      ]}
    />
  );
}

export function WithTaxAndSavedItems() {
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', name: 'Design work', count: 7.5, unit: 'hours', price: 120, tax: 'std' },
    { id: '2', name: 'Printed lookbooks', count: 150, price: 11.4, tax: 'low' },
  ]);
  return (
    <LineItems
      items={items}
      onChange={setItems}
      onNew={() => ({ id: `new-${items.length}-${Date.now()}`, name: '', count: 1, price: null })}
      reorder
      taxRates={[
        { id: 'std', name: 'VAT', rate: 0.2 },
        { id: 'low', name: 'VAT', rate: 0.09 },
      ]}
      saved={[
        { id: 'a', name: 'Site photography', price: 850, unit: 'days', tax: 'std' },
        { id: 'b', name: 'Retainer, one month', price: 2400, tax: 'std' },
      ]}
    />
  );
}
