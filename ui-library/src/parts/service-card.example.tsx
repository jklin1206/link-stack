import { useState } from 'react';
import { ServiceCard } from '../ui/ServiceCard';

export default function Example() {
  const [chosen, setChosen] = useState('cut');
  return (
    <div style={{ display: 'grid', gap: 12, width: '100%', maxWidth: 480 }}>
      <ServiceCard
        name="Cut and finish"
        minutes={60}
        price={68}
        line="Wash, cut and blow-dry, with time to talk about it first."
        rating={4.8}
        reviews={212}
        chosen={chosen === 'cut'}
        onPick={() => setChosen('cut')}
      />
      <ServiceCard
        name="Full color"
        minutes={120}
        price={110}
        from
        line="One color from root to end."
        chosen={chosen === 'color'}
        onPick={() => setChosen('color')}
      />
    </div>
  );
}
