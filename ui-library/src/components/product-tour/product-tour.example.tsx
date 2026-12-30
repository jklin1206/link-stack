import { useState } from 'react';
import { Button } from '../../base/Controls';
import { ProductTour } from './ProductTour';

const steps = [
  {
    target: '[data-tour="new"]',
    title: 'Book a visit',
    text: 'Start with the customer. The rest fills in.',
  },
  {
    target: '[data-tour="crew"]',
    title: 'See your crew',
    text: 'Who is free today, and where they are.',
  },
  {
    target: '[data-tour="reports"]',
    title: 'Reports come back here',
    text: 'Photos and signatures arrive as jobs finish.',
  },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button data-tour="new" icon="add">
          New visit
        </Button>
        <Button data-tour="crew" quiet icon="users">
          Crew
        </Button>
        <Button data-tour="reports" quiet icon="file">
          Reports
        </Button>
      </div>
      <Button quiet onClick={() => setOpen(true)}>
        Show me around
      </Button>
      <ProductTour steps={steps} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
