import { useState } from 'react';
import { Button } from '../ui/Controls';
import { Popover } from '../ui/Popover';
import { Switch } from '../ui/Switch';

export default function Example() {
  const [hasPrices, setPrices] = useState(true);
  const [hasDone, setDone] = useState(false);
  return (
    <Popover
      title="Display"
      trigger={
        <Button quiet icon="settings">
          Display
        </Button>
      }
    >
      <Switch label="Prices" checked={hasPrices} onChange={setPrices} />
      <Switch label="Finished orders" checked={hasDone} onChange={setDone} />
    </Popover>
  );
}
