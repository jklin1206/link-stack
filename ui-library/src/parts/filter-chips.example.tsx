import { useState } from 'react';
import { FilterChips } from '../ui/FilterChips';

export default function Example() {
  const [values, setValues] = useState(['late']);
  return (
    <FilterChips
      label="Status"
      values={values}
      onChange={setValues}
      options={[
        { value: 'late', label: 'Late', count: 3 },
        { value: 'today', label: 'Due today', count: 8 },
        { value: 'mine', label: 'Mine', count: 12 },
      ]}
    />
  );
}
