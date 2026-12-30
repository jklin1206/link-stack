import { useState } from 'react';
import { Button } from '../../base/Controls';
import { format } from '../format/format';
import { ProgressRing } from './ProgressRing';

export default function Example() {
  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <ProgressRing label="Orders checked" value={68} />
      <ProgressRing label="Steps done" value={3} max={5} text="3/5" />
    </div>
  );
}

export function Large() {
  const [rows, setRows] = useState(1200);
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
      <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
        <ProgressRing size="large" label="Importing the price list" value={rows} max={2400} />
        <div className="part-box">
          <strong>Importing the price list</strong>
          <p>{format.number(rows)} of 2,400 rows</p>
        </div>
      </div>
      <Button quiet onClick={() => setRows(rows >= 2400 ? 0 : rows + 240)}>
        {rows >= 2400 ? 'Start again' : 'Read 240 more'}
      </Button>
    </div>
  );
}
