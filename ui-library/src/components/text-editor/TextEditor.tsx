'use client';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import '../../base/base.css';
import { activeMarks, continueList, toggleBlock, toggleInline, type Edit } from './markdownEdits';
import { pastedFiles } from '../../base/pastedFiles';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './TextEditor.css';

export type TextEditorProps = {
  /** What the person writes. It is the label of the box. */
  label: string;
  hideLabel?: boolean | undefined;
  /** Markdown. */
  value: string;
  onChange: (value: string) => void;
  /** Saves a picture and gives its address. Without it, there is no picture button. */
  onImage?: ((file: File) => Promise<string>) | undefined;
  /** Shows the Markdown as it will look. It adds "Write" and "Preview". */
  preview?: ((markdown: string) => ReactNode) | undefined;
  placeholder?: string | undefined;
  rows?: number | undefined;
  hint?: string | undefined;
  problem?: string | undefined;
  disabled?: boolean | undefined;
};

type Command = 'bold' | 'italic' | 'heading' | 'bullets' | 'numbers' | 'quote' | 'code' | 'link';
type Ask = { kind: 'link' } | { kind: 'image'; file: File };

const isMac = typeof navigator !== 'undefined' && /Mac|iP(hone|ad)/.test(navigator.platform);
const mod = isMac ? '⌘' : 'Ctrl+';
const shift = isMac ? '⇧' : 'Shift+';

const tools: { id: Command; icon: IconName; label: string; keys?: string }[] = [
  { id: 'bold', icon: 'bold', label: 'Bold', keys: `${mod}B` },
  { id: 'italic', icon: 'italic', label: 'Italic', keys: `${mod}I` },
  { id: 'heading', icon: 'heading', label: 'Heading' },
  { id: 'bullets', icon: 'list', label: 'Bulleted list', keys: `${mod}${shift}8` },
  { id: 'numbers', icon: 'listNumbers', label: 'Numbered list', keys: `${mod}${shift}7` },
  { id: 'quote', icon: 'quote', label: 'Quote', keys: `${mod}${shift}9` },
  { id: 'code', icon: 'code', label: 'Code', keys: `${mod}E` },
  { id: 'link', icon: 'link', label: 'Link', keys: `${mod}K` },
];

export function TextEditor({
  label,
  hideLabel,
  value,
  onChange,
  onImage,
  preview,
  placeholder,
  rows = 10,
  hint,
  problem,
  disabled,
}: TextEditorProps) {
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [view, setView] = useState('write');
  const [selection, setSelection] = useState<[number, number]>([0, 0]);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [answer, setAnswer] = useState('');
  const [dragging, setDragging] = useState(false);
  const [at, setAt] = useState(0);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const marks = activeMarks(value, ...selection);

  /** Writes through the browser, so its own undo and redo keep working. */
  const apply = ({ from, to, insert, start, end }: Edit) => {
    const box = area.current!;
    box.focus();
    box.setSelectionRange(from, to);
    const done = document.execCommand(insert ? 'insertText' : 'delete', false, insert);
    if (!done) {
      box.setRangeText(insert, from, to);
      onChange(box.value);
    }
    box.setSelectionRange(start, end);
    setSelection([start, end]);
  };
  const command = (name: Command) => {
    const box = area.current!;
    const [start, end] = [box.selectionStart, box.selectionEnd];
    if (name === 'link') {
      setSelection([start, end]);
      setAnswer('');
      return setAsk({ kind: 'link' });
    }
    if (name === 'bold') return apply(toggleInline(box.value, start, end, '**'));
    if (name === 'italic') return apply(toggleInline(box.value, start, end, '_'));
    if (name === 'code') return apply(toggleInline(box.value, start, end, '`'));
    apply(toggleBlock(box.value, start, end, name));
  };
  const picture = (files: Iterable<File> | null | undefined) => {
    const file = [...(files ?? [])].find((each) => each.type.startsWith('image/'));
    if (!file || !onImage || disabled) return false;
    setAnswer('');
    setAsk({ kind: 'image', file });
    return true;
  };
  const insert = () => {
    if (!ask) return;
    const [start, end] = selection;
    const chosen = value.slice(start, end);
    const put = (markdown: string) => {
      setAsk(null);
      setView('write');
      requestAnimationFrame(() => {
        const caret = start + markdown.length;
        apply({ from: start, to: end, insert: markdown, start: caret, end: caret });
      });
    };
    if (ask.kind === 'link') {
      const url = answer.trim();
      if (!url) return;
      const address = /^(https?:|mailto:|\/|#)/i.test(url) ? url : `https://${url}`;
      return put(`[${chosen || url}](${address})`);
    }
    void run('image', async () => {
      const url = await onImage!(ask.file);
      put(`![${answer.trim().replace(/[[\]]/g, '')}](${url})`);
    });
  };
  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const box = event.currentTarget;
    const main = isMac ? event.metaKey : event.ctrlKey;
    if (main) {
      const byShift: Record<string, Command> = {
        Digit7: 'numbers',
        Digit8: 'bullets',
        Digit9: 'quote',
      };
      const plain: Record<string, Command> = { b: 'bold', i: 'italic', e: 'code', k: 'link' };
      const found = event.shiftKey ? byShift[event.code] : plain[event.key.toLowerCase()];
      if (!found) return;
      event.preventDefault();
      // The app may use ⌘K for its own commands.
      event.stopPropagation();
      command(found);
    } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      const edit = continueList(box.value, box.selectionStart, box.selectionEnd);
      if (!edit) return;
      event.preventDefault();
      apply(edit);
    }
  };
  const buttons: { id: string; icon: IconName; label: string; keys?: string }[] = [
    ...tools,
    ...(onImage ? [{ id: 'image', icon: 'image' as const, label: 'Picture' }] : []),
    { id: 'undo', icon: 'undo', label: 'Undo', keys: `${mod}Z` },
    { id: 'redo', icon: 'redo', label: 'Redo', keys: `${mod}${shift}Z` },
  ];
  const press = (tool: string) => {
    if (tool === 'image') picker.current?.click();
    else if (tool === 'undo' || tool === 'redo') {
      area.current!.focus();
      document.execCommand(tool);
    } else command(tool as Command);
  };
  const writes = view === 'write';

  return (
    <div
      className="part-box part-editor"
      data-invalid={problem !== undefined ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <label htmlFor={id} className={hideLabel ? 'part-hidden' : 'part-editor-label'}>
        {label}
      </label>
      <div
        className="part-editor-box"
        data-dragging={dragging ? '' : undefined}
        onDragOver={(event) => {
          if (!onImage || !event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(event) => {
          setDragging(false);
          if (picture(event.dataTransfer.files)) event.preventDefault();
        }}
      >
        <div className="part-editor-bar">
          <div
            role="toolbar"
            aria-label="Format"
            aria-controls={id}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
              if (!by) return;
              event.preventDefault();
              const all = [...event.currentTarget.querySelectorAll('button')];
              const next = (at + by + all.length) % all.length;
              setAt(next);
              all[next]!.focus();
            }}
          >
            {buttons.map((tool, index) => (
              <IconButton
                key={tool.id}
                data-tool={tool.id}
                icon={tool.icon}
                label={tool.keys ? `${tool.label} (${tool.keys})` : tool.label}
                aria-label={tool.label}
                {...(tools.some((each) => each.id === tool.id) && {
                  'aria-pressed': marks.has(tool.id),
                })}
                tabIndex={index === at ? 0 : -1}
                disabled={disabled || !writes}
                stays
                onClick={() => press(tool.id)}
              />
            ))}
          </div>
          {preview && (
            <SegmentedControl
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'write', label: 'Write' },
                { value: 'preview', label: 'Preview' },
              ]}
            />
          )}
        </div>
        {ask && (
          <div
            className="part-editor-ask"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setAsk(null);
                area.current?.focus();
              }
              if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                event.preventDefault();
                insert();
              }
            }}
          >
            <TextField
              key={ask.kind}
              ref={(node) => node?.focus()}
              label={ask.kind === 'link' ? 'Address of the link' : 'What the picture shows'}
              hint={
                ask.kind === 'image'
                  ? `${ask.file.name}. People who cannot see it hear this.`
                  : undefined
              }
              value={answer}
              onChange={setAnswer}
            />
            <Button quiet onClick={() => setAsk(null)}>
              Cancel
            </Button>
            <Button busy={isBusy('image')} onClick={insert}>
              {ask.kind === 'link' ? 'Add link' : 'Add picture'}
            </Button>
            {failure('image') && <Problem>{failure('image')}</Problem>}
          </div>
        )}
        <textarea
          id={id}
          ref={area}
          hidden={!writes}
          rows={rows}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          aria-invalid={problem !== undefined || undefined}
          aria-describedby={hint || problem ? `${id}-says` : undefined}
          onChange={(event) => {
            onChange(event.target.value);
            setSelection([event.target.selectionStart, event.target.selectionEnd]);
          }}
          onSelect={(event) =>
            setSelection([event.currentTarget.selectionStart, event.currentTarget.selectionEnd])
          }
          onKeyDown={keys}
          onPaste={(event) => {
            if (picture(pastedFiles(event.clipboardData))) event.preventDefault();
          }}
        />
        {!writes && preview && (
          <div className="part-editor-preview" style={{ minHeight: `${rows * 24 + 32}px` }}>
            {value.trim() ? preview(value) : <p>Nothing to preview yet.</p>}
          </div>
        )}
        {onImage && (
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              picture(event.target.files);
              event.target.value = '';
            }}
          />
        )}
      </div>
      {problem !== undefined ? (
        <span id={`${id}-says`} role="alert" className="part-problem">
          {problem}
        </span>
      ) : (
        hint && (
          <span id={`${id}-says`} className="part-editor-hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}
