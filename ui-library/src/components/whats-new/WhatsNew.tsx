'use client';
import { Popover as Base } from '@base-ui/react/popover';
import { useState } from 'react';
import { Button, Icon, Problem, Tag } from '../../base/Controls';
import { format } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import { usePortal } from '../../base/portal';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { TextArea } from '../text-area/TextArea';
import { useSafeClose } from '../../base/useSafeClose';
import { useTasks } from '../../base/useTasks';
import './WhatsNew.css';

export type NewsItem = {
  id: string;
  title: string;
  text?: string | undefined;
  /** ISO date. */
  date: string;
  /** Such as "New" or "Fixed". */
  type?: string | undefined;
  unread?: boolean | undefined;
};

export type FeedbackKind = 'idea' | 'problem' | 'other';

export type WhatsNewProps = {
  news: NewsItem[];
  onOpen: (id: string) => void;
  /** Without it, there is no feedback form. */
  onFeedback?: ((text: string, kind: FeedbackKind) => void | Promise<void>) | undefined;
  /** When it opens, so the app can mark the news as seen. */
  onSeen?: (() => void) | undefined;
  /** `corner` floats over the page. `button` sits where it is put. `inline` fills a frame of another site. */
  place?: 'corner' | 'button' | 'inline' | undefined;
  label?: string | undefined;
};

function Panel({ news, onOpen, onFeedback }: WhatsNewProps) {
  const [view, setView] = useState('news');
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  const [missing, setMissing] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const send = () => {
    if (!text.trim()) return setMissing(true);
    void run(
      'send',
      () => onFeedback!(text.trim(), kind),
      () => {
        setText('');
        setSent(true);
      },
    );
  };
  return (
    <>
      <div className="part-news-top">
        {onFeedback ? (
          <SegmentedControl
            label="Show"
            value={view}
            onChange={(next) => {
              setView(next);
              setSent(false);
            }}
            options={[
              { value: 'news', label: 'What’s new' },
              { value: 'feedback', label: 'Feedback' },
            ]}
          />
        ) : (
          <strong>What’s new</strong>
        )}
      </div>
      {view === 'news' ? (
        news.length ? (
          <ul>
            {news.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onOpen(item.id)}>
                  <span>
                    {item.type && <Tag tone={item.unread ? 'busy' : 'plain'}>{item.type}</Tag>}
                    <time dateTime={item.date}>{format.date(item.date)}</time>
                    {item.unread && <i role="img" aria-label="Not read" />}
                  </span>
                  <strong>{item.title}</strong>
                  {item.text && <span>{item.text}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="part-news-none">Nothing new yet.</p>
        )
      ) : sent ? (
        <div className="part-news-sent" role="status">
          <Icon name="check" />
          <strong>Sent. Thank you.</strong>
          <Button quiet onClick={() => setSent(false)}>
            Send another
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={(event) => event.preventDefault()}>
          <SegmentedControl
            label="Kind"
            value={kind}
            onChange={(next) => setKind(next as FeedbackKind)}
            options={[
              { value: 'idea', label: 'Idea' },
              { value: 'problem', label: 'Problem' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <TextArea
            label="Your feedback"
            hideLabel
            rows={5}
            placeholder={
              kind === 'problem'
                ? 'What happened, and what did you expect?'
                : 'What is on your mind?'
            }
            value={text}
            problem={missing && !text.trim() ? 'Write a few words first.' : undefined}
            onChange={setText}
          />
          {failure('send') && <Problem>{failure('send')}</Problem>}
          <Button busy={isBusy('send')} onClick={send}>
            Send
          </Button>
        </form>
      )}
    </>
  );
}

export function WhatsNew(props: WhatsNewProps) {
  const { news, onSeen, place = 'corner', label = 'What’s new' } = props;
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const close = useSafeClose((next) => {
    setOpen(next);
    if (next) onSeen?.();
  });
  const unread = news.filter((item) => item.unread).length;
  if (place === 'inline') {
    return (
      <div className="part-box part-news" data-inline="">
        <Panel {...props} />
      </div>
    );
  }
  return (
    <Base.Root open={isOpen} onOpenChange={close.onOpenChange}>
      <Base.Trigger
        className="part-box part-news-open"
        data-place={place}
        aria-label={unread ? `${label}, ${format.count(unread)} not read` : label}
      >
        <Icon name="megaphone" />
        <span>{label}</span>
        {unread > 0 && <i aria-hidden="true">{unread}</i>}
      </Base.Trigger>
      <Base.Portal container={portal}>
        <Base.Positioner
          className="part-positioner"
          side={place === 'corner' ? 'top' : 'bottom'}
          align="end"
          sideOffset={8}
        >
          <Base.Popup
            className="part-box part-popup part-news"
            aria-label={label}
            onInput={close.onInput}
          >
            <Panel
              {...props}
              onOpen={(id) => {
                setOpen(false);
                props.onOpen(id);
              }}
            />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
