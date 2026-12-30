'use client';
import { useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Tag } from '../../base/Controls';
import { dateOf, sayDay, type Day } from '../../base/dates';
import { Rating } from '../rating/Rating';
import { useSettled } from '../../base/useSettled';
import './Review.css';

export type ReviewProps = {
  name: string;
  src?: string;
  rating: number;
  day?: Day;
  text?: string;
  /** What it is about, such as the service and the person. */
  about?: string;
  tags?: string[];
  /** The answer of the business. */
  reply?: { from: string; text: string };
  /** Actions, such as a Reply button. */
  children?: ReactNode;
};

export function Review({
  name,
  src,
  rating,
  day,
  text,
  about,
  tags,
  reply,
  children,
}: ReviewProps) {
  const [thisYear] = useState(() => new Date().getFullYear());
  // When another review takes this place, a press meant for the last one does not count.
  const settled = useSettled(`${name} ${day} ${text}`);
  return (
    <article className="part-box part-review">
      <header>
        <Avatar name={name} {...(src && { src })} />
        <div>
          <strong>{name}</strong>
          <p>
            {[
              about,
              day &&
                sayDay(day, {
                  year: dateOf(day).getFullYear() === thisYear ? undefined : 'numeric',
                }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <Rating value={rating} label={`Rating from ${name}`} showValue={false} />
      </header>
      {text && <p>{text}</p>}
      {tags && (
        <div className="part-tags">
          {tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
      )}
      {reply && (
        <div className="part-reply">
          <strong>{reply.from}</strong>
          <p>{reply.text}</p>
        </div>
      )}
      {children && (
        <div className="part-actions" {...settled}>
          {children}
        </div>
      )}
    </article>
  );
}
