'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import { Skeleton } from '../skeleton/Skeleton';
import { TextArea } from '../text-area/TextArea';
import { useTasks } from '../../base/useTasks';
import './HelpArticle.css';

export type HelpArticleProps = {
  title?: string | undefined;
  /** What it answers, in one sentence. */
  line?: string | undefined;
  /** ISO date. */
  updated?: string | undefined;
  /** The text, with `h2` and `h3` headings. They make the list of contents. */
  children?: ReactNode;
  /** The way up: the help center, then the topic. */
  path?: { label: string; onPress: () => void }[] | undefined;
  related?: { id: string; title: string }[] | undefined;
  onOpen?: ((id: string) => void) | undefined;
  /** `comment` comes with a "No" that says what was missing. */
  onRate?: ((helpful: boolean, comment?: string) => void | Promise<void>) | undefined;
  onContact?: (() => void) | undefined;
  loading?: boolean | undefined;
  problem?: string | undefined;
  onRetry?: (() => void) | undefined;
};

type Heading = { id: string; text: string; level: number };

/** The headings of the article, and the one that is being read. */
function useContents(box: HTMLElement | null) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [current, setCurrent] = useState('');
  useEffect(() => {
    if (!box) return;
    const read = () => {
      const found = [...box.querySelectorAll('h2, h3')].map((each, at) => {
        each.id ||= `part-section-${at + 1}`;
        return { id: each.id, text: each.textContent ?? '', level: Number(each.tagName[1]) };
      });
      setHeadings((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
    };
    const spy = () => {
      const all = [...box.querySelectorAll('h2, h3')];
      const passed = all.filter((each) => each.getBoundingClientRect().top < 160);
      setCurrent((passed.at(-1) ?? all[0])?.id ?? '');
    };
    read();
    spy();
    const changes = new MutationObserver(read);
    changes.observe(box, { childList: true, subtree: true, characterData: true });
    document.addEventListener('scroll', spy, true);
    return () => {
      changes.disconnect();
      document.removeEventListener('scroll', spy, true);
    };
  }, [box]);
  return { headings, current, setCurrent };
}

function Rate({
  onRate,
  onContact,
}: {
  onRate: NonNullable<HelpArticleProps['onRate']>;
  onContact: (() => void) | undefined;
}) {
  const [step, setStep] = useState<'ask' | 'why' | 'yes' | 'no'>('ask');
  const [comment, setComment] = useState('');
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const rate = (helpful: boolean, text?: string) =>
    void run(
      helpful ? 'yes' : 'no',
      () => onRate(helpful, text),
      () => setStep(helpful ? 'yes' : 'no'),
    );
  const failed = failure('yes') ?? failure('no');
  return (
    <section className="part-article-rate" aria-label="Was this helpful?">
      {step === 'ask' && (
        <div>
          <strong>Was this helpful?</strong>
          <Button quiet icon="thumbUp" busy={isBusy('yes')} onClick={() => rate(true)}>
            Yes
          </Button>
          <Button quiet icon="thumbDown" onClick={() => setStep('why')}>
            No
          </Button>
        </div>
      )}
      {step === 'why' && (
        <form onSubmit={(event) => event.preventDefault()}>
          <TextArea
            label="What was missing?"
            optional
            rows={3}
            value={comment}
            onChange={setComment}
          />
          <Button busy={isBusy('no')} onClick={() => rate(false, comment.trim() || undefined)}>
            Send
          </Button>
        </form>
      )}
      {(step === 'yes' || step === 'no') && (
        <div role="status">
          <Icon name="check" />
          <strong>Thanks for telling us.</strong>
          {step === 'no' && onContact && (
            <Button quiet onClick={onContact}>
              Contact support
            </Button>
          )}
        </div>
      )}
      {failed && <Problem>{failed}</Problem>}
    </section>
  );
}

export function HelpArticle({
  title,
  line,
  updated,
  children,
  path = [],
  related = [],
  onOpen,
  onRate,
  onContact,
  loading,
  problem,
  onRetry,
}: HelpArticleProps) {
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const { headings, current, setCurrent } = useContents(body);
  const [isListOpen, setListOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const go = (id: string) => {
    setListOpen(false);
    setCurrent(id);
    const heading = root.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!heading) return;
    heading.tabIndex = -1;
    heading.scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
  };
  const contents = headings.length > 1 && (
    <ul>
      {headings.map((each) => (
        <li key={each.id} data-level={each.level}>
          <button
            type="button"
            aria-current={each.id === current ? 'location' : undefined}
            onClick={() => go(each.id)}
          >
            {each.text}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <article ref={root} className="part-box part-article">
      {path.length > 0 && (
        <nav aria-label="Path">
          {path.map((step) => (
            <span key={step.label}>
              <button type="button" onClick={step.onPress}>
                {step.label}
              </button>
              <Icon name="right" />
            </span>
          ))}
        </nav>
      )}
      {problem !== undefined ? (
        <div role="alert">
          <EmptyState icon="warning" title={problem}>
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
          </EmptyState>
        </div>
      ) : loading ? (
        <Skeleton count={8} label="Loading the article" />
      ) : title === undefined ? (
        <EmptyState icon="search" title="Article not found" line="It may have moved." />
      ) : (
        <div className="part-article-grid" data-contents={contents ? '' : undefined}>
          <header>
            <h1>{title}</h1>
            {line && <p>{line}</p>}
            {updated && <span>Updated {format.date(updated)}</span>}
          </header>
          {contents && (
            <aside data-open={isListOpen ? '' : undefined}>
              <strong>On this page</strong>
              <button
                type="button"
                aria-expanded={isListOpen}
                onClick={() => setListOpen(!isListOpen)}
              >
                On this page
                <Icon name="down" />
              </button>
              {contents}
            </aside>
          )}
          <div className="part-article-main">
            <div ref={setBody} className="part-article-body">
              {children}
            </div>
            {onRate && <Rate onRate={onRate} onContact={onContact} />}
            {related.length > 0 && (
              <section aria-label="Related articles" className="part-article-related">
                <h2>Related articles</h2>
                <ul>
                  {related.map((each) => (
                    <li key={each.id}>
                      <button type="button" onClick={() => onOpen?.(each.id)}>
                        <Icon name="file" />
                        {each.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {onContact && (
              <p className="part-article-contact">
                Still stuck?{' '}
                <button type="button" onClick={onContact}>
                  Contact support
                </button>
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
