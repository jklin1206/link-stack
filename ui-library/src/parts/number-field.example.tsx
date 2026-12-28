import { useState } from 'react';
import { NumberField } from '../ui/NumberField';

export default function Example() {
  const [count, setCount] = useState<number | null>(12);
  return (
    <NumberField
      label="Boxes"
      value={count}
      onChange={setCount}
      min={1}
      max={500}
      hint="24 in stock"
    />
  );
}

export function Money() {
  const [budget, setBudget] = useState<number | null>(2500);
  return (
    <NumberField
      suggested
      label="Highest price"
      value={budget}
      onChange={setBudget}
      step={100}
      min={0}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
    />
  );
}
