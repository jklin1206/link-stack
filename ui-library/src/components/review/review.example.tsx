import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Review } from './Review';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 24, width: '100%', maxWidth: 480 }}>
      <Review
        name="Maya Lindqvist"
        rating={5}
        day="2027-01-09"
        about="Cut and finish with Ana"
        text="Listened first, then cut. It has kept its shape for two weeks."
        tags={['On time', 'Friendly']}
        reply={{ from: 'Salon Halden', text: 'Thank you, Maya. See you in spring.' }}
      />
      <Review
        name="Tom Okafor"
        rating={3}
        day="2027-01-05"
        about="Beard"
        text="Good work, a long wait."
      >
        <Button quiet>Reply</Button>
      </Review>
    </div>
  );
}

const waiting = [
  { name: 'Ida Berg', rating: 4, text: 'The bread was still warm.' },
  { name: 'Jon Bell', rating: 2, text: 'They had no rye left at noon.' },
  { name: 'Ana Ruiz', rating: 5, text: 'Lovely cake for the school fair.' },
];

export function OneByOne() {
  const [at, setAt] = useState(0);
  const review = waiting[at];
  return review ? (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <Review {...review}>
        <Button quiet onClick={() => setAt(at + 1)}>
          Mark as read
        </Button>
      </Review>
    </div>
  ) : (
    <div style={{ display: 'grid', gap: 8, justifyItems: 'start' }}>
      <p>All {waiting.length} reviews are read.</p>
      <Button quiet onClick={() => setAt(0)}>
        Read them again
      </Button>
    </div>
  );
}
