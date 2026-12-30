import { useState } from 'react';
import { AgentField } from './AgentField';
import { TextField } from '../text-field/TextField';

export default function Example() {
  const [number, setNumber] = useState('INV-2207');
  const [total, setTotal] = useState('1,556.00');
  const [mine, setMine] = useState<string[]>([]);
  const [source, setSource] = useState('');
  return (
    <div style={{ display: 'grid', gap: 20, maxWidth: 440 }}>
      <AgentField
        filled={!mine.includes('number')}
        why="From page 1 of the invoice"
        onSource={() => setSource('Page 1: Invoice number INV-2207')}
        onUndo={() => {
          setNumber('');
          setMine([...mine, 'number']);
        }}
      >
        <TextField
          label="Invoice number"
          value={number}
          onChange={(next) => {
            setNumber(next);
            setMine([...mine, 'number']);
          }}
        />
      </AgentField>
      <AgentField
        unsure
        filled={!mine.includes('total')}
        why="The scan shows 1,556 or 1,536"
        onUndo={() => {
          setTotal('');
          setMine([...mine, 'total']);
        }}
      >
        <TextField
          label="Total"
          inputMode="decimal"
          suffix="USD"
          value={total}
          onChange={(next) => {
            setTotal(next);
            setMine([...mine, 'total']);
          }}
        />
      </AgentField>
      {source && <p role="status">{source}</p>}
    </div>
  );
}
