'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Status } from '../../base/Controls';
import { useLeaving } from '../../base/useLeaving';
import { useTasks } from '../../base/useTasks';
import '../bulk-bar/BulkBar.css';
import './SaveBar.css';

export type SaveBarProps = {
  /** How many fields differ from what is saved. At zero the bar goes away. */
  count: number;
  onSave: () => void | Promise<void>;
  /** Puts the saved values back. */
  onDiscard: () => void;
  saveLabel?: string;
};

/** Put it at the end of the form. While it shows, the browser asks before the tab closes. */
export function SaveBar({ count, onSave, onDiscard, saveLabel = 'Save' }: SaveBarProps) {
  const { isBusy, failure, run, clear } = useTasks({ forgets: true });
  const bar = useRef<HTMLDivElement>(null);
  const failed = failure('save');
  useEffect(() => {
    const form = bar.current?.closest('form') ?? document;
    if (!failed) return;
    form.addEventListener('input', clear);
    return () => form.removeEventListener('input', clear);
  }, [failed, clear]);
  const isOpen = count > 0;
  useEffect(() => {
    if (!isOpen) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [isOpen]);
  const { isShown, isLeaving } = useLeaving(isOpen);
  const [said, setSaid] = useState(count);
  if (count > 0 && count !== said) setSaid(count);
  if (!isShown) return null;
  return (
    <div
      ref={bar}
      className="part-box part-bulk part-save-bar"
      role="group"
      aria-label="Changes not saved"
      data-leaving={isLeaving ? '' : undefined}
      inert={isLeaving}
    >
      <Status problem={failed}>
        {said} {said === 1 ? 'change' : 'changes'} not saved
      </Status>
      <Button quiet disabled={isBusy('save')} onClick={onDiscard}>
        Discard
      </Button>
      <Button once busy={isBusy('save')} onClick={() => run('save', onSave)}>
        {saveLabel}
      </Button>
    </div>
  );
}
