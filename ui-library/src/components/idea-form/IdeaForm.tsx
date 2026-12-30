'use client';
import { useDeferredValue, useId, useRef, useState, type Ref } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import '../../base/keyboard';
import '../../base/base.css';
import type { Idea } from '../idea-list/IdeaCard';
import { Select } from '../select/Select';
import { TextArea } from '../text-area/TextArea';
import { useTasks } from '../../base/useTasks';
import { VoteButton } from '../vote-button/VoteButton';
import './IdeaForm.css';

export type IdeaDraft = { title: string; details: string; category?: string | undefined };

export type IdeaFormProps = {
  /** Add it to the list. When it fails, the text stays. */
  onPost: (draft: IdeaDraft) => void | Promise<void>;
  /** The ideas that may be the same. They show while the person types. */
  ideas?: Idea[] | undefined;
  /** Finds them in another way, such as on a server. */
  similar?: ((title: string) => Idea[]) | undefined;
  onOpen?: ((id: string) => void) | undefined;
  onVote?: ((id: string, voted: boolean) => void | Promise<void>) | undefined;
  voteReason?: ((idea: Idea) => string | undefined) | string | undefined;
  categories?: string[] | undefined;
  /** The words in the closed form. */
  placeholder?: string | undefined;
  /** Why this person cannot post, such as "Sign in to share an idea". */
  reason?: string | undefined;
  /** The title field, to move the focus there from a button elsewhere. */
  ref?: Ref<HTMLInputElement> | undefined;
};

const stop = new Set(
  'the and for with that this from have should would could into when what our your can not are add make more all new'.split(
    ' ',
  ),
);
const stems = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && !stop.has(word))
    .map((word) => word.slice(0, 5));

/** The ideas that share words with a title, the closest first. */
export function similarIdeas(title: string, ideas: Idea[], most = 3) {
  const wanted = [...new Set(stems(title))];
  if (!wanted.length) return [];
  return ideas
    .filter((idea) => idea.mergedInto === undefined)
    .map((idea) => {
      const [inTitle, inText] = [stems(idea.title), stems(idea.text ?? '')];
      const hits = wanted.filter((stem) => inTitle.includes(stem) || inText.includes(stem));
      const score = hits.reduce((sum, stem) => sum + (inTitle.includes(stem) ? 3 : 1), 0);
      // One shared word out of many is chance, not the same wish.
      return { idea, score: hits.length * 3 >= wanted.length ? score : 0 };
    })
    .filter(({ score }) => score >= 3)
    .sort((a, b) => b.score - a.score || b.idea.votes - a.idea.votes)
    .slice(0, most)
    .map(({ idea }) => idea);
}

export function IdeaForm({
  onPost,
  ideas = [],
  similar,
  onOpen,
  onVote,
  voteReason,
  categories,
  placeholder = 'Share an idea',
  reason,
  ref,
}: IdeaFormProps) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<string>();
  const [isOpen, setOpen] = useState(false);
  const [posted, setPosted] = useState('');
  const [missing, setMissing] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const field = useRef<HTMLInputElement | null>(null);
  const alike = useId();
  const typed = useDeferredValue(title);
  const matches = typed.trim() ? (similar?.(typed) ?? similarIdeas(typed, ideas)) : [];
  const open = isOpen || Boolean(title || details);

  const close = () => {
    setOpen(false);
    setTitle('');
    setDetails('');
    setCategory(undefined);
    setMissing(false);
  };
  const post = () => {
    if (!title.trim()) {
      setMissing(true);
      return field.current?.focus();
    }
    void run(
      'post',
      () => onPost({ title: title.trim(), details: details.trim(), category }),
      () => {
        setPosted(title.trim());
        close();
      },
    );
  };

  return (
    <form
      className="part-panel part-idea-form"
      aria-label="Share an idea"
      data-open={open ? '' : undefined}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        post();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !title && !details) {
          setOpen(false);
          field.current?.blur();
        }
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) post();
      }}
    >
      {posted && !open && (
        <div className="part-idea-posted" role="status">
          <Icon name="check" />
          <span>
            <strong>Posted.</strong> {posted}
          </span>
          <button type="button" aria-label="Dismiss" onClick={() => setPosted('')}>
            <Icon name="cross" />
          </button>
        </div>
      )}
      <label className="part-idea-title">
        <Icon name="add" />
        <input
          ref={(node) => {
            field.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          aria-label={open ? 'Title of your idea' : placeholder}
          placeholder={open ? 'Say it in one line' : placeholder}
          value={title}
          maxLength={120}
          readOnly={isBusy('post') || reason !== undefined}
          aria-invalid={missing && !title.trim() ? true : undefined}
          aria-describedby={matches.length ? alike : undefined}
          onFocus={() => reason === undefined && setOpen(true)}
          onChange={(event) => setTitle(event.target.value)}
        />
        {reason !== undefined && <span>{reason}</span>}
      </label>
      {open && (
        <>
          {missing && !title.trim() && <Problem>Give your idea a title.</Problem>}
          {matches.length > 0 && (
            <section className="part-idea-alike" id={alike} aria-live="polite">
              <h3>Already asked? Add your vote there.</h3>
              <ul>
                {matches.map((idea) => (
                  <li key={idea.id}>
                    <VoteButton
                      layout="row"
                      count={idea.votes}
                      voted={idea.voted ?? false}
                      label={idea.title}
                      reason={typeof voteReason === 'function' ? voteReason(idea) : voteReason}
                      onVote={(voted) => onVote?.(idea.id, voted)}
                    />
                    <button type="button" onClick={() => onOpen?.(idea.id)}>
                      {idea.title}
                      {idea.status && <span>{idea.status.label}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <TextArea
            label="Details"
            optional
            rows={3}
            placeholder="What are you trying to do, and what gets in the way?"
            value={details}
            onChange={setDetails}
          />
          <div className="part-idea-send">
            {categories && (
              <Select
                label="Category"
                hideLabel
                placeholder="Category"
                icon="tag"
                options={categories.map((each) => ({ value: each, label: each }))}
                value={category}
                onChange={setCategory}
              />
            )}
            {failure('post') && <Problem>{failure('post')}</Problem>}
            <Button quiet onClick={close}>
              Cancel
            </Button>
            <Button busy={isBusy('post')} onClick={post}>
              Post idea
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
