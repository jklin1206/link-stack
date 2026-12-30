'use client';
import { Menu as Base } from '@base-ui/react/menu';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { format, shortenMiddle } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import { pastedFiles } from '../../base/pastedFiles';
import { usePortal } from '../../base/portal';
import { useTasks } from '../../base/useTasks';
import { Tooltip } from '../tooltip/Tooltip';
import './Message.css';

export type MessageAttachment = {
  id: string;
  name: string;
  /** In bytes. */
  size?: number;
  /** The media type, such as "image/png". */
  type?: string;
  /** A picture of it, for an image. */
  preview?: string | undefined;
  /** From 0 to 1 while it uploads. Send waits. */
  progress?: number | undefined;
  /** Why it did not upload. Send waits until it is removed or tried again. */
  problem?: string | undefined;
  /** With `problem`: it can never be taken, such as a wrong type. There is no "Try again". */
  final?: boolean | undefined;
};

export type MessageModel = {
  value: string;
  label: string;
  /** One line that says what this choice is for. */
  line?: string;
  icon?: IconName;
  disabled?: boolean;
};

export type MessageProps = {
  /** The box empties when it returns. When a promise is rejected, the text stays. */
  onSend: (text: string) => void | Promise<void>;
  placeholder: string;
  /** The text, when the app keeps the draft, such as one for each chat. Pass `onChange` too. */
  value?: string | undefined;
  onChange?: ((text: string) => void) | undefined;
  /** The files that go with the message. The app uploads them and keeps them. */
  attachments?: MessageAttachment[] | undefined;
  /** Gives the files from the button, a drop or a paste. Without it, there is no button. */
  onAttach?: ((files: File[]) => void) | undefined;
  onRemoveAttachment?: ((id: string) => void) | undefined;
  onRetryAttachment?: ((id: string) => void) | undefined;
  /** The file types the dialog offers, such as ".pdf,image/*". */
  accept?: string | undefined;
  /** A model or an agent to choose from a menu. */
  model?:
    | {
        /** What is chosen, such as "Model". */
        label: string;
        options: MessageModel[];
        value: string;
        onChange: (value: string) => void;
      }
    | undefined;
  /** Nothing can be sent now, such as when the monthly limit is reached. Say why, and what to do. */
  blocked?:
    { reason: string; action?: { label: string; onPress: () => void } | undefined } | undefined;
  /** What the agent is looking at, such as "End mills". */
  about?: string | undefined;
  /** A setting of two or three values. Each press takes the next one. */
  choice?:
    | { label: string; options: string[]; value: string; onChange: (value: string) => void }
    | undefined;
  /** The last message sent. It shows above the box, which keeps its place. */
  sent?: string | undefined;
  /** True while the agent answers. With `onStop`, a Stop button stands beside Send. */
  working?: boolean | undefined;
  /** Stops the answer. What the agent wrote so far stays. Escape in the box does the same. */
  onStop?: (() => void) | undefined;
  autoFocus?: boolean | undefined;
};

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

function File({
  file,
  onRemove,
  onRetry,
}: {
  file: MessageAttachment;
  onRemove?: (() => void) | undefined;
  onRetry?: (() => void) | undefined;
}) {
  const kind = /\.([a-z0-9]{1,5})$/i.exec(file.name)?.[1]?.toUpperCase();
  const uploading = file.progress !== undefined && file.progress < 1 && !file.problem;
  return (
    <li data-failed={file.problem ? '' : undefined}>
      {file.preview ? (
        <img src={file.preview} alt="" />
      ) : (
        <span className="part-thumb">
          <Icon name={file.problem ? 'warning' : 'file'} />
        </span>
      )}
      <span className="part-file">
        <Tooltip text={file.name}>
          <span>{shortenMiddle(file.name, 24)}</span>
        </Tooltip>
        {file.problem ? (
          <span role="alert">
            {file.problem}
            {onRetry && (
              <button type="button" onClick={onRetry}>
                Try again
              </button>
            )}
          </span>
        ) : (
          <span>
            {uploading
              ? `Uploading ${format.percent(Math.round(file.progress! * 100) / 100)}`
              : [kind, file.size !== undefined && format.bytes(file.size)]
                  .filter(Boolean)
                  .join(' · ')}
          </span>
        )}
      </span>
      {onRemove && <IconButton icon="cross" label={`Remove ${file.name}`} onClick={onRemove} />}
      {uploading && <i style={{ width: `${file.progress! * 100}%` }} />}
    </li>
  );
}

function ModelMenu({ model }: { model: NonNullable<MessageProps['model']> }) {
  const portal = usePortal();
  const chosen = model.options.find((option) => option.value === model.value);
  return (
    <Base.Root modal={false}>
      <Base.Trigger
        className="part-model"
        aria-label={`${model.label}: ${chosen?.label ?? 'None'}`}
      >
        {chosen?.icon && <Icon name={chosen.icon} />}
        <span>{chosen?.label ?? model.label}</span>
        <Icon name="down" />
      </Base.Trigger>
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" side="top" align="start" sideOffset={8}>
          <Base.Popup className="part-box part-popup part-model-popup">
            <Base.RadioGroup value={model.value} onValueChange={model.onChange}>
              {model.options.map((option) => (
                <Base.RadioItem
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled ?? false}
                  className="part-item"
                  closeOnClick
                >
                  {option.icon && <Icon name={option.icon} />}
                  <span className="part-option">
                    <span>{option.label}</span>
                    {option.line && <span>{option.line}</span>}
                  </span>
                  <Base.RadioItemIndicator className="part-last">
                    <Icon name="check" />
                  </Base.RadioItemIndicator>
                </Base.RadioItem>
              ))}
            </Base.RadioGroup>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export function Message({
  onSend,
  placeholder,
  value,
  onChange,
  attachments = [],
  onAttach,
  onRemoveAttachment,
  onRetryAttachment,
  accept,
  model,
  blocked,
  about,
  choice,
  sent,
  working,
  onStop,
  autoFocus,
}: MessageProps) {
  const [own, setOwn] = useState('');
  const text = value ?? own;
  const latest = useRef(text);
  useEffect(() => {
    latest.current = text;
  }, [text]);
  const change = (next: string) => {
    setOwn(next);
    onChange?.(next);
  };
  const box = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [isOver, setOver] = useState(false);
  const { isBusy, failure, run } = useTasks();
  const message = text.trim();
  const waiting = attachments.some(
    (file) => !file.problem && file.progress !== undefined && file.progress < 1,
  );
  const broken = attachments.some((file) => file.problem);
  const hasSomething = !!message || attachments.length > 0;
  const why = blocked
    ? blocked.reason
    : waiting
      ? 'A file is still uploading.'
      : broken
        ? 'Remove the file that failed first.'
        : undefined;

  const send = () => {
    if (!hasSomething || why) return;
    const was = text;
    void run(
      'send',
      () => onSend(message),
      // Text typed while it was sent stays.
      () => latest.current === was && change(''),
    );
    box.current?.focus();
  };
  const attach = (files: File[] | FileList | null | undefined) => {
    if (files?.length && onAttach && !blocked) onAttach([...files]);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Dropping is a shortcut. The button does the same.
    <div
      className="part-message"
      onDragOver={(event) => {
        if (!onAttach || blocked || !hasFiles(event)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        if (!onAttach || !hasFiles(event)) return;
        event.preventDefault();
        setOver(false);
        attach(event.dataTransfer.files);
      }}
    >
      <div className="part-sent" role="status">
        {sent && <p key={sent}>{sent}</p>}
      </div>
      <div className="part-panel" data-blocked={blocked ? '' : undefined}>
        {blocked && (
          <div className="part-blocked" role="status">
            <Icon name="info" />
            <span>{blocked.reason}</span>
            {blocked.action && (
              <button type="button" onClick={blocked.action.onPress}>
                {blocked.action.label}
              </button>
            )}
          </div>
        )}
        {attachments.length > 0 && (
          <ul className="part-files" aria-label="Attached files">
            {attachments.map((file) => (
              <File
                key={file.id}
                file={file}
                onRemove={onRemoveAttachment && (() => onRemoveAttachment(file.id))}
                onRetry={
                  onRetryAttachment && !file.final ? () => onRetryAttachment(file.id) : undefined
                }
              />
            ))}
          </ul>
        )}
        <textarea
          ref={box}
          className="part-soft-edge"
          rows={2}
          aria-label="Message"
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The app asks for it on a new chat only.
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={text}
          disabled={!!blocked}
          readOnly={isBusy('send')}
          onChange={(event) => change(event.target.value)}
          onPaste={(event) => {
            const files = onAttach ? pastedFiles(event.clipboardData) : [];
            if (!files.length) return;
            event.preventDefault();
            attach(files);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && working && onStop) {
              event.stopPropagation();
              return onStop();
            }
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
        />
        {failure('send') && <Problem>{failure('send')}</Problem>}
        <div className="part-tools">
          {onAttach && (
            <>
              <input
                ref={picker}
                type="file"
                multiple
                hidden
                accept={accept}
                onChange={(event) => {
                  attach(event.target.files);
                  event.target.value = '';
                }}
              />
              <IconButton
                icon="attach"
                label="Attach files"
                disabled={!!blocked}
                onClick={() => picker.current?.click()}
              />
            </>
          )}
          {model && <ModelMenu model={model} />}
          {about && <span className="part-about">{about}</span>}
          {choice && (
            <button
              type="button"
              className="part-choice"
              aria-label={`${choice.label}: ${choice.value}`}
              onClick={() => {
                const next = choice.options.indexOf(choice.value) + 1;
                choice.onChange(choice.options[next % choice.options.length] ?? choice.value);
              }}
            >
              {choice.value}
            </button>
          )}
          <span className="part-send">
            {working && onStop && (
              <Button quiet onClick={onStop}>
                Stop
              </Button>
            )}
            <Button
              aria-label="Send"
              disabled={!hasSomething || !!why}
              busy={isBusy('send')}
              onClick={send}
            >
              <Icon name="up" />
            </Button>
          </span>
        </div>
        {isOver && (
          <div className="part-drop">
            <Icon name="upload" />
            Drop to attach
          </div>
        )}
      </div>
    </div>
  );
}
