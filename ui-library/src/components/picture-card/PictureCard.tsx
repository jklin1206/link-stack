'use client';
import type { ReactNode } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import './PictureCard.css';

export type PictureCardProps = {
  /** The same id as in `PictureViewer`, so the picture grows from this card and goes back to it. */
  id: string;
  src: string;
  /** What the picture shows, when the title does not say it. */
  alt?: string;
  title: string;
  /** One quiet fact, such as who made it. */
  line?: string;
  onOpen: () => void;
  /** One or two quiet buttons. They show over the picture on hover and focus, and always on a phone. */
  actions?: ReactNode;
  /** The level of its title under the title of the page or the group. */
  level?: 2 | 3;
};

export function PictureCard({
  id,
  src,
  alt = '',
  title,
  line,
  onOpen,
  actions,
  level = 2,
}: PictureCardProps) {
  const Title = level === 2 ? 'h2' : 'h3';
  return (
    <article className="part-box part-picture-card">
      <span className="part-picture" data-part-picture={id}>
        <img src={src} alt={alt} />
      </span>
      <div className="part-words">
        <Title>
          <button type="button" onClick={onOpen}>
            {title}
          </button>
        </Title>
        {line && <p>{line}</p>}
      </div>
      {actions && <div className="part-over">{actions}</div>}
    </article>
  );
}
