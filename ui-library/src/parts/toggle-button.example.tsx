import { useState } from 'react';
import { ToggleButton } from '../ui/ToggleButton';

export default function Example() {
  const [isMine, setMine] = useState(true);
  const [isLate, setLate] = useState(false);
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <ToggleButton label="Only mine" icon="user" pressed={isMine} onChange={setMine} />
      <ToggleButton label="Late" icon="clock" pressed={isLate} onChange={setLate} />
    </div>
  );
}
