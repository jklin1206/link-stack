import { useState, type ReactNode } from 'react';
import { Button } from '../../base/Controls';
import { DocumentView } from './DocumentView';

const Page = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 400 520" fontFamily="sans-serif" fontSize="13" fill="#1c1c1f">
    {children}
  </svg>
);
const pages = [
  <Page key="1">
    <text x="32" y="56" fontSize="22" fontWeight="600">
      Invoice
    </text>
    <text x="32" y="84">
      Harbor Tooling, Dayton
    </text>
    <text x="256" y="56">
      INV-2207
    </text>
    <text x="256" y="84">
      January 14, 2027
    </text>
    <line x1="32" x2="368" y1="120" y2="120" stroke="#d2d2da" />
    <text x="32" y="150">
      End mills, 10 mm, 40 at $38
    </text>
    <text x="310" y="150">
      $1,520
    </text>
    <text x="32" y="176">
      Freight
    </text>
    <text x="310" y="176">
      $36
    </text>
  </Page>,
  <Page key="2">
    <text x="32" y="56">
      Total
    </text>
    <text x="300" y="56" fontWeight="600">
      $1,556
    </text>
    <text x="32" y="84">
      Pay within 30 days
    </text>
  </Page>,
];
const marks = [
  { id: 'number', page: 1, left: 63, top: 7.5, width: 17, height: 5, label: 'Number: INV-2207' },
  { id: 'total', page: 2, left: 73.5, top: 7.5, width: 14, height: 5, label: 'Total: $1,556' },
];

export default function Example() {
  const [current, setCurrent] = useState<string>();
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {marks.map((mark) => (
          <Button key={mark.id} quiet onClick={() => setCurrent(mark.id)}>
            {mark.label}
          </Button>
        ))}
      </div>
      <DocumentView
        name="harbor-january.pdf"
        pages={pages}
        marks={marks}
        current={current}
        onMark={setCurrent}
      />
    </div>
  );
}
