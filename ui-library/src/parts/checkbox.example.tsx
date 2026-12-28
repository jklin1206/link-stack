import { useState } from 'react';
import { Checkbox } from '../ui/Checkbox';

const lines = ['End mills', 'Gloves', 'Coolant'];

export default function Example() {
  const [chosen, setChosen] = useState(['End mills']);
  const all = chosen.length === lines.length;
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Checkbox
        label="Whole order"
        checked={all ? true : chosen.length ? 'some' : false}
        onChange={() => setChosen(all ? [] : lines)}
      />
      {lines.map((line) => (
        <div key={line} style={{ paddingLeft: 28 }}>
          <Checkbox
            label={line}
            checked={chosen.includes(line)}
            onChange={(on) =>
              setChosen(on ? [...chosen, line] : chosen.filter((other) => other !== line))
            }
          />
        </div>
      ))}
    </div>
  );
}

export function WithHelp() {
  const [isOn, setOn] = useState(true);
  return (
    <Checkbox
      label="Send in parts"
      line="What is in stock leaves today."
      checked={isOn}
      onChange={setOn}
    />
  );
}
