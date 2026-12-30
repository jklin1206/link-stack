import { useRef } from 'react';
import { ReadingBar } from './ReadingBar';

const sections = ['Scope', 'Orders', 'Prices', 'Delivery', 'Payment', 'Ending it'];

export default function Example() {
  const contract = useRef<HTMLDivElement>(null);
  return (
    <div className="part-panel" style={{ overflow: 'hidden' }}>
      <h2 style={{ padding: '16px 20px' }}>Supply agreement, Harbor Tooling</h2>
      <ReadingBar of={contract} />
      <div
        ref={contract}
        role="region"
        aria-label="Supply agreement"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
        tabIndex={0}
        style={{
          height: 280,
          padding: 20,
          overflowY: 'auto',
          borderRadius: '0 0 var(--part-radius) var(--part-radius)',
          outlineOffset: -2,
        }}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          {sections.map((name, at) => (
            <section key={name}>
              <h3>
                {at + 1}. {name}
              </h3>
              <p>
                Both sides follow this section for every order under the agreement. A change counts
                only when both sides sign it. If an order says something else, this comes first.
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
