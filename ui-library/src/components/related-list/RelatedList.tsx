'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Icon, Tag, type Tone } from '../../base/Controls';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import './RelatedList.css';

export type Related = {
  id: string;
  name: string;
  /** One quiet line under the name. */
  line?: string;
  /** At the end, such as an amount or a date. */
  end?: ReactNode;
  tag?: { text: string; tone?: Tone };
  icon?: IconName;
  /** Shows a picture or initials of the name. */
  person?: boolean;
  src?: string;
  onOpen?: () => void;
};

export type RelatedListProps = {
  title: string;
  items: Related[];
  /** Such as "Add a contact". */
  add?: { label: string; onPress: () => void };
  empty?: string;
  /** More than this fold away. */
  most?: number;
  /** The id of the one that is open beside the list. It stays marked and in view. */
  current?: string | undefined;
};

/** A short list of what belongs to one record: people, deals, other conversations. */
export function RelatedList({
  title,
  items,
  add,
  empty = 'None yet.',
  most = 4,
  current,
}: RelatedListProps) {
  const [isAll, setAll] = useState(false);
  const isFolded = !isAll && !items.slice(most).some((each) => each.id === current);
  const shown = isFolded ? items.slice(0, most) : items;
  const chosen = useRef<HTMLLIElement>(null);
  const first = useRef(current);
  useLayoutEffect(() => {
    // Not at first sight, which would move the page.
    if (current !== first.current) chosen.current?.scrollIntoView({ block: 'nearest' });
    first.current = undefined;
  }, [current]);
  return (
    <section className="part-box part-related" aria-label={title}>
      <header>
        <h3>{title}</h3>
        {items.length > 0 && <span>{format.count(items.length)}</span>}
        {add && <IconButton icon="add" label={add.label} onClick={add.onPress} />}
      </header>
      {items.length === 0 ? (
        <p className="part-related-empty">{empty}</p>
      ) : (
        <ul>
          {shown.map((each) => {
            const inside = (
              <>
                {each.person || each.src ? (
                  <Avatar name={each.name} size="small" {...(each.src && { src: each.src })} />
                ) : (
                  <span className="part-related-mark">
                    <Icon name={each.icon ?? 'file'} />
                  </span>
                )}
                <span className="part-related-name">
                  <strong>{each.name}</strong>
                  {each.line && <span>{each.line}</span>}
                </span>
                {each.tag && <Tag tone={each.tag.tone}>{each.tag.text}</Tag>}
                {each.end && <span className="part-related-end">{each.end}</span>}
              </>
            );
            return (
              <li key={each.id} ref={each.id === current ? chosen : undefined}>
                {each.onOpen ? (
                  <button
                    type="button"
                    aria-current={each.id === current || undefined}
                    onClick={each.onOpen}
                  >
                    {inside}
                  </button>
                ) : (
                  <div>{inside}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {items.length > most && (
        <button type="button" className="part-related-more" onClick={() => setAll(!isAll)}>
          {!isFolded ? 'Show fewer' : `Show all ${format.count(items.length)}`}
        </button>
      )}
    </section>
  );
}
