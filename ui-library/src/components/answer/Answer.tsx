'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import './Answer.css';

export type AnswerProps = {
  /** The text, with a `Source` right after each claim. Use `p` for more than one paragraph. */
  children?: ReactNode;
  /** True while the agent still writes. */
  writing?: boolean;
};

export type SourceProps = {
  /** The name inside the sentence, such as "Kestrel quote". */
  name: string;
  title: string;
  /** The line in the source that proves the claim. */
  detail: string;
  /** Opens the source itself. */
  href?: string;
};

const closeDelayMs = 120;

export function Answer({ children, writing }: AnswerProps) {
  return (
    <div className="part-panel part-answer" aria-busy={writing}>
      {children}
      {writing && (
        <span className="part-writing" role="status">
          Writing
        </span>
      )}
    </div>
  );
}

export function Source({ name, title, detail, href }: SourceProps) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const closing = useRef<number>(undefined);
  const [isOpen, setOpen] = useState(false);

  const open = () => {
    window.clearTimeout(closing.current);
    const from = root.current;
    const box = card.current;
    const answer = from?.closest<HTMLElement>('.part-answer, .part-markdown');
    if (!from || !box || !answer) return;
    const left = Math.max(8, Math.min(from.offsetLeft, answer.clientWidth - box.offsetWidth - 8));
    const place = from.getBoundingClientRect();
    const height = box.offsetHeight + 7;
    const isAbove = place.bottom + height > window.innerHeight && place.top > height;
    box.style.left = `${left}px`;
    box.style.top = `${isAbove ? from.offsetTop - height : from.offsetTop + from.offsetHeight + 7}px`;
    box.style.transformOrigin = `${from.offsetLeft - left + 20}px ${isAbove ? '100%' : '0'}`;
    setOpen(true);
  };
  const close = () => {
    window.clearTimeout(closing.current);
    setOpen(false);
  };

  return (
    <span
      ref={root}
      className="part-source"
      onPointerEnter={(event) => event.pointerType === 'mouse' && open()}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'mouse') return;
        if (event.currentTarget.contains(document.activeElement)) return;
        closing.current = window.setTimeout(close, closeDelayMs);
      }}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onFocus={open}
        onClick={(event) => {
          event.currentTarget.focus();
          open();
        }}
      >
        {name}
      </button>
      <span ref={card} id={id} className="part-card" data-open={isOpen ? '' : undefined}>
        <strong>{title}</strong>
        <span>{detail}</span>
        {href && (
          <a href={href} target="_blank" rel="noreferrer">
            Open the source
          </a>
        )}
      </span>
    </span>
  );
}
