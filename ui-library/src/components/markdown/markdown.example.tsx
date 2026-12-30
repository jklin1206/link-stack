import { useEffect, useState } from 'react';
import { Button } from '../../base/Controls';
import { Markdown } from './Markdown';

const answer = `Two orders are late, and only one **stops work**.

| Order | Supplier | Days late | Value |
| --- | --- | ---: | ---: |
| [PO-6038](/orders/6038) | Harbor Tooling | 4 | $1,520.00 |
| [PO-4807](/orders/4807) | Kestrel Supply | 1 | $212.40 |

## What to do today

1. Send the customs form to Harbor[^harbor]. Without it the end mills stay at the port.
2. Leave the coolant. Tulsa has \`14 days\` of it.
   - The next load leaves Reno on Monday.

- [x] Read both supplier emails
- [ ] Send the form

> Dayton runs out of 6 mm end mills on Thursday.

\`\`\`json
{ "order": "PO-6038", "status": "held_at_customs" }
\`\`\``;

const sources = {
  harbor: { name: 'Harbor email', title: 'Jan 14, 9:14', detail: 'A customs form is missing.' },
};

export default function Example() {
  const [end, setEnd] = useState(answer.length);
  const writing = end < answer.length;
  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => setEnd(end + 6), 40);
    return () => clearTimeout(timer);
  }, [end, writing]);
  return (
    <div className="part-panel" style={{ padding: 24 }}>
      <Markdown
        text={answer.slice(0, end)}
        writing={writing}
        source={(id) => sources[id as keyof typeof sources]}
        onLink={() => {}}
      />
      <div style={{ marginTop: 16 }}>
        <Button quiet disabled={writing} onClick={() => setEnd(0)}>
          Write it again
        </Button>
      </div>
    </div>
  );
}
