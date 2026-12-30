'use client';
import { useState } from 'react';
import { Button } from '../../base/Controls';
import { format as write } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import { Skeleton } from '../skeleton/Skeleton';
import './RankedList.css';

export type RankedItem = {
  id: string;
  label: string;
  /** What ranks it, such as votes or revenue. */
  value: number;
  /** A second fact, such as "12 Pro customers". */
  line?: string | undefined;
};

export type RankedListProps = {
  /** What it ranks, such as "Top requests by revenue". */
  title: string;
  items: RankedItem[];
  format?: ((value: number) => string) | undefined;
  onOpen?: ((id: string) => void) | undefined;
  /** How many show before "Show all". */
  most?: number | undefined;
  loading?: boolean | undefined;
  empty?: string | undefined;
};

export function RankedList({
  title,
  items,
  format = write.count,
  onOpen,
  most = 5,
  loading,
  empty = 'Nothing to rank yet.',
}: RankedListProps) {
  const [all, setAll] = useState(false);
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const top = sorted[0]?.value || 1;
  return (
    <section className="part-panel part-ranked" aria-label={title}>
      <h2>{title}</h2>
      {loading && !items.length ? (
        <Skeleton count={most} label={`Loading ${title}`} />
      ) : !items.length ? (
        <p>{empty}</p>
      ) : (
        <ol>
          {(all ? sorted : sorted.slice(0, most)).map((item) => {
            const inside = (
              <>
                <span>
                  {item.label}
                  {item.line && <span>{item.line}</span>}
                </span>
                <span>{format(item.value)}</span>
                <i aria-hidden="true">
                  <i style={{ width: `${Math.max(0, item.value / top) * 100}%` }} />
                </i>
              </>
            );
            return (
              <li key={item.id}>
                {onOpen ? (
                  <button type="button" onClick={() => onOpen(item.id)}>
                    {inside}
                  </button>
                ) : (
                  <div>{inside}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {!all && sorted.length > most && (
        <Button quiet onClick={() => setAll(true)}>
          Show all {write.count(sorted.length)}
        </Button>
      )}
    </section>
  );
}
