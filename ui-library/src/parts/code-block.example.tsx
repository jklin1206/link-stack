import { CodeBlock } from '../ui/CodeBlock';

export default function Example() {
  return (
    <CodeBlock
      title="order.json"
      code={`{
  "number": "PO-4021",
  "supplier": "Harbor Tooling",
  "lines": [
    { "item": "End mill, 6 mm", "count": 40, "price": 38 }
  ]
}`}
    />
  );
}
