'use client';
import { useRef, useState } from 'react';
import { Button, Icon, Status } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './FileDrop.css';

export type FileDropProps = {
  /** What to drop, such as "Drop the price list here". */
  label: string;
  /** What fits, such as "CSV or Excel, up to 10 MB". */
  hint?: string;
  /** File endings, such as [".csv", ".xlsx"]. */
  accept?: string[];
  multiple?: boolean;
  onFiles: (files: File[]) => void | Promise<void>;
};

export function FileDrop({ label, hint, accept, multiple, onFiles }: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [isOver, setOver] = useState(false);
  const [refused, setRefused] = useState<string>();
  const { isBusy, failure, run } = useTasks({ forgets: true });

  const take = (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, multiple ? undefined : 1);
    if (!files.length) return;
    const wrong =
      accept && files.find((file) => !accept.some((end) => file.name.toLowerCase().endsWith(end)));
    setRefused(wrong && `${wrong.name} does not fit. Use ${accept?.join(' or ')}.`);
    if (!wrong) void run('files', () => onFiles(files));
  };

  return (
    <div
      className="part-box part-file-drop"
      data-over={isOver ? '' : undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        take(event.dataTransfer.files);
      }}
    >
      <Icon name="upload" />
      <strong>{label}</strong>
      <Status problem={refused ?? failure('files')}>{hint}</Status>
      <Button quiet busy={isBusy('files')} onClick={() => input.current?.click()}>
        Choose {multiple ? 'files' : 'a file'}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={accept?.join(',')}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = '';
        }}
      />
    </div>
  );
}
