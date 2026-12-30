'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { format, shortenMiddle } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { Menu } from '../menu/Menu';
import { PickMenu } from '../../base/PickMenu';
import { useTasks } from '../../base/useTasks';
import './ReplyBox.css';

export type ReplyMode = 'reply' | 'note';

export type SavedReply = { id: string; title: string; text: string; group?: string };

export type Reply = { text: string; mode: ReplyMode; files: File[]; close: boolean };

export type DraftAsk = {
  tone: string;
  shorter: boolean;
  /** What the person wrote before. A draft may build on it. */
  current: string;
};

export type DraftSource = { id: string; title: string; onOpen?: () => void };

export type ReplyBoxProps = {
  /** Who gets the reply. */
  to: { name: string; address?: string };
  /**
   * Return a function to offer "Take back": it stops the message, and the box gets the text again.
   * A rejected promise keeps the text.
   */
  onSend: (reply: Reply) => void | (() => void) | Promise<void | (() => void)>;
  savedReplies?: SavedReply[];
  /** Fills `{first_name}` in a saved reply. `first_name` comes from `to` by itself. */
  fill?: Record<string, string>;
  /**
   * Writes a draft. Call `write` with the text so far, as often as you like. Return the sources,
   * or `null` when nothing was found to answer from.
   */
  onDraft?: (
    ask: DraftAsk,
    write: (text: string) => void,
    signal: AbortSignal,
  ) => Promise<{ sources?: DraftSource[] } | null>;
  tones?: string[];
  /** A name for the text, such as the id of the conversation. The text stays when the person leaves. */
  draftKey?: string;
  mode?: ReplyMode;
  onModeChange?: (mode: ReplyMode) => void;
  /** Set false when nothing can be closed. */
  canClose?: boolean;
};

const kept = new Map<string, string>();
const storeKey = (key: string) => `part-reply ${key}`;
const read = (key: string) => {
  if (kept.has(key)) return kept.get(key)!;
  try {
    return localStorage.getItem(storeKey(key)) ?? '';
  } catch {
    return '';
  }
};
const keep = (key: string, text: string) => {
  kept.set(key, text);
  try {
    if (text) localStorage.setItem(storeKey(key), text);
    else localStorage.removeItem(storeKey(key));
  } catch {
    // Without storage the text still stays until the page reloads.
  }
};

export const fillIn = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (all, name: string) => values[name] ?? all);

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

type Draft =
  | { state: 'writing' | 'done'; before: string; sources: DraftSource[] }
  | { state: 'none' | 'failed' };

/** A reply to the customer, or a note for the team. Put `key={conversationId}` on it. */
export function ReplyBox(props: ReplyBoxProps) {
  return <Box key={props.draftKey ?? ''} {...props} />;
}

function Box({
  to,
  onSend,
  savedReplies = [],
  fill,
  onDraft,
  tones = ['Friendly', 'Neutral', 'Formal'],
  draftKey,
  mode: given,
  onModeChange,
  canClose = true,
}: ReplyBoxProps) {
  const [own, setOwn] = useState<ReplyMode>('reply');
  const mode = given ?? own;
  const setMode = (next: ReplyMode) => {
    setOwn(next);
    onModeChange?.(next);
  };
  const isNote = mode === 'note';
  const [texts, setTexts] = useState<Record<ReplyMode, string>>(() => ({
    reply: draftKey === undefined ? '' : read(`${draftKey} reply`),
    note: draftKey === undefined ? '' : read(`${draftKey} note`),
  }));
  const text = texts[mode];
  const setText = (next: string, into: ReplyMode = mode) => {
    setTexts((old) => ({ ...old, [into]: next }));
    if (draftKey !== undefined) keep(`${draftKey} ${into}`, next);
  };
  const [files, setFiles] = useState<File[]>([]);
  const [draft, setDraft] = useState<Draft>();
  const [tone, setTone] = useState(tones[0] ?? 'Neutral');
  const [undo, setUndo] = useState<{ run: () => void; reply: Reply }>();
  const [isPicking, setPicking] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const stop = useRef<AbortController>(null);
  useEffect(() => () => stop.current?.abort(), []);

  const isWriting = draft?.state === 'writing';
  const ready = (text.trim() !== '' || files.length > 0) && !isWriting;
  const mod = isMac() ? '⌘' : 'Ctrl ';
  const firstName = to.name.split(' ')[0] ?? to.name;
  const focus = () => requestAnimationFrame(() => area.current?.focus());

  const send = (close: boolean) => {
    if (!ready || isBusy('send')) return;
    const reply: Reply = { text: text.trim(), mode, files, close };
    void run('send', async () => {
      const result = onSend(reply);
      const back = result instanceof Promise ? await result : result;
      setText('', reply.mode);
      setFiles([]);
      setDraft(undefined);
      setUndo(typeof back === 'function' ? { run: back, reply } : undefined);
    });
    area.current?.focus();
  };

  const write = async (shorter: boolean, nextTone = tone) => {
    if (!onDraft) return;
    const before = draft && 'before' in draft ? draft.before : text;
    const current = text;
    const sources = draft && 'sources' in draft ? draft.sources : [];
    stop.current?.abort();
    const control = new AbortController();
    stop.current = control;
    setTone(nextTone);
    setUndo(undefined);
    setDraft({ state: 'writing', before, sources: [] });
    try {
      const found = await onDraft(
        { tone: nextTone, shorter, current },
        (next) => !control.signal.aborted && setText(next, 'reply'),
        control.signal,
      );
      if (control.signal.aborted) return;
      if (!found) {
        setText(current, 'reply');
        return setDraft({ state: 'none' });
      }
      setDraft({ state: 'done', before, sources: found.sources ?? sources });
    } catch (error) {
      if (control.signal.aborted) return;
      setText(current, 'reply');
      setDraft({ state: 'failed' });
      reportError(error);
    }
  };
  const discard = () => {
    stop.current?.abort();
    if (draft && 'before' in draft) setText(draft.before, 'reply');
    setDraft(undefined);
    focus();
  };

  const insert = (id: string) => {
    const saved = savedReplies.find((each) => each.id === id);
    if (!saved) return;
    const filled = fillIn(saved.text, { first_name: firstName, ...fill });
    const box = area.current;
    const from = box?.selectionStart ?? text.length;
    const till = box?.selectionEnd ?? from;
    const next = text.slice(0, from) + filled + text.slice(till);
    setText(next);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(from + filled.length, from + filled.length);
    });
  };

  const label = isNote ? 'Internal note' : `Reply to ${to.name}`;
  const isEmpty = text === '' && files.length === 0 && !draft && !failure('send');

  return (
    <div
      className="part-box part-reply"
      data-mode={mode}
      data-empty={isEmpty ? '' : undefined}
      onKeyDown={(event) => {
        const isMod = event.metaKey || event.ctrlKey;
        if (event.key === 'Enter' && isMod) {
          event.preventDefault();
          send(event.shiftKey && canClose && !isNote);
        } else if (isMod && event.key.toLowerCase() === 'j' && onDraft && !isNote) {
          event.preventDefault();
          void write(false);
        } else if (isMod && event.key === ';' && savedReplies.length) {
          event.preventDefault();
          setPicking(true);
        } else if (event.key === 'Escape') {
          if (isWriting) {
            event.stopPropagation();
            discard();
          } else if (event.target === area.current) area.current?.blur();
        }
      }}
    >
      {undo && (
        <p className="part-reply-undo" role="status">
          <Icon name="check" />
          <span>
            {undo.reply.mode === 'note'
              ? 'Note added'
              : undo.reply.close
                ? 'Sent and closed'
                : `Sent to ${to.name}`}
          </span>
          <button
            type="button"
            onClick={() => {
              undo.run();
              setMode(undo.reply.mode);
              setText(undo.reply.text, undo.reply.mode);
              setFiles(undo.reply.files);
              setUndo(undefined);
              focus();
            }}
          >
            Take back
          </button>
          <IconButton icon="cross" label="Dismiss" onClick={() => setUndo(undefined)} />
        </p>
      )}
      <div className="part-reply-card">
        <div className="part-reply-top">
          <div className="part-reply-modes" role="group" aria-label="Kind of message">
            {(['reply', 'note'] as const).map((each) => (
              <button
                key={each}
                type="button"
                data-reply-mode={each}
                aria-pressed={mode === each}
                onClick={() => {
                  setMode(each);
                  focus();
                }}
              >
                {each === 'note' && <Icon name="lock" />}
                {each === 'note' ? 'Note' : 'Reply'}
              </button>
            ))}
          </div>
          <p className="part-reply-to">
            {isNote ? (
              'Only your team sees this'
            ) : (
              <>
                To <strong>{to.name}</strong>
                {to.address && <span> {to.address}</span>}
              </>
            )}
          </p>
        </div>
        {draft && !isNote && (
          <div className="part-reply-draft" role="status" data-state={draft.state}>
            {draft.state === 'writing' && (
              <>
                <Icon name="agent" />
                <span className="part-reply-shimmer">Writing a draft</span>
                <button type="button" onClick={discard}>
                  Stop
                </button>
              </>
            )}
            {draft.state === 'done' && (
              <>
                <Icon name="agent" />
                <span>Draft. Check it before you send.</span>
                <span className="part-reply-draft-actions">
                  <Menu
                    trigger={
                      <button type="button" aria-label={`Tone: ${tone}`}>
                        {tone}
                        <Icon name="down" />
                      </button>
                    }
                    items={tones.map((each) => ({
                      label: each,
                      checked: each === tone,
                      onPress: () => void write(false, each),
                    }))}
                  />
                  <button type="button" onClick={() => void write(true)}>
                    Shorter
                  </button>
                  <button type="button" onClick={discard}>
                    {draft.before ? 'Back to my text' : 'Discard'}
                  </button>
                </span>
              </>
            )}
            {draft.state === 'none' && (
              <>
                <Icon name="info" />
                <span>Nothing found to answer from. Write it yourself.</span>
                <button type="button" onClick={() => setDraft(undefined)}>
                  Close
                </button>
              </>
            )}
            {draft.state === 'failed' && (
              <>
                <Icon name="warning" />
                <span>The draft failed. Your text is unchanged.</span>
                <button type="button" onClick={() => void write(false)}>
                  Try again
                </button>
                <button type="button" onClick={() => setDraft(undefined)}>
                  Close
                </button>
              </>
            )}
          </div>
        )}
        <textarea
          className="part-soft-edge"
          ref={area}
          rows={1}
          aria-label={label}
          placeholder={isNote ? 'Add a note for your team' : `Reply to ${firstName}`}
          value={text}
          readOnly={isBusy('send') || isWriting}
          aria-busy={isWriting || undefined}
          onChange={(event) => {
            setText(event.target.value);
            setUndo(undefined);
          }}
        />
        {draft && 'sources' in draft && draft.sources.length > 0 && !isNote && (
          <ul className="part-reply-sources" aria-label="Sources used">
            {draft.sources.map((source) => (
              <li key={source.id}>
                <button type="button" onClick={source.onOpen}>
                  <Icon name="file" />
                  {source.title}
                </button>
              </li>
            ))}
          </ul>
        )}
        {files.length > 0 && (
          <ul className="part-reply-files" aria-label="Files to send">
            {files.map((file, at) => (
              <li key={`${file.name} ${at}`}>
                <Icon name="attach" />
                <span>{shortenMiddle(file.name, 24)}</span>
                <small>{format.bytes(file.size)}</small>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => setFiles(files.filter((_, each) => each !== at))}
                >
                  <Icon name="cross" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {failure('send') && <Problem>{failure('send')} Your text is still here.</Problem>}
        <div className="part-reply-tools">
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              setFiles((old) => [...old, ...(event.target.files ?? [])]);
              event.target.value = '';
            }}
          />
          <IconButton
            icon="attach"
            label="Attach files"
            onClick={() => fileInput.current?.click()}
          />
          {savedReplies.length > 0 && (
            <PickMenu
              label="Saved replies"
              chosen={[]}
              open={isPicking}
              onOpenChange={setPicking}
              onPick={insert}
              options={savedReplies.map((each) => ({
                id: each.id,
                label: each.title,
                words: each.text,
                ...(each.group && { group: each.group }),
                mark: <Icon name="list" />,
              }))}
              foot={() => (
                <p className="part-reply-preview">
                  Names fill in for {firstName}. Search finds words in the text too.
                </p>
              )}
              trigger={<IconButton icon="list" label={`Saved replies (${mod};)`} />}
            />
          )}
          {onDraft && !isNote && (
            <button
              type="button"
              className="part-reply-ai"
              aria-label="Draft"
              disabled={isWriting}
              onClick={() => void write(false)}
              title={`Draft with AI (${mod}J)`}
            >
              <Icon name="agent" />
              <span>Draft</span>
            </button>
          )}
          <span className="part-reply-hint" aria-hidden="true">
            <kbd>{mod}↵</kbd> {isNote ? 'add note' : 'send'}
          </span>
          <div className="part-reply-send">
            {isNote || !canClose ? (
              <Button disabled={!ready} busy={isBusy('send')} onClick={() => send(false)}>
                {isNote ? 'Add note' : 'Send'}
              </Button>
            ) : (
              <span className="part-reply-split" role="group" aria-label="Send">
                <Button disabled={!ready} busy={isBusy('send')} onClick={() => send(false)}>
                  Send
                </Button>
                <Menu
                  side="top"
                  align="end"
                  items={[
                    { label: 'Send', keys: `${mod}↵`, onPress: () => send(false) },
                    { label: 'Send and close', keys: `${mod}⇧↵`, onPress: () => send(true) },
                  ]}
                  trigger={
                    <Button aria-label="More ways to send" disabled={!ready || isBusy('send')}>
                      <Icon name="down" />
                    </Button>
                  }
                />
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
