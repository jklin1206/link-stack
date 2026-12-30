'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../base/Controls';
import './CopyButton.css';

export type CopyButtonProps = {
  /** What goes to the clipboard. */
  text: string;
  /** Leave it out to show only the icon. */
  label?: string;
};

const shownForMs = 1400;

export function CopyButton({ text, label }: CopyButtonProps) {
  const [result, setResult] = useState<'Copied' | 'Not copied'>();
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('Copied');
    } catch {
      setResult('Not copied');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(undefined), shownForMs);
  };
  const icon = result === 'Copied' ? 'check' : result ? 'cross' : 'copy';
  return (
    <button
      type="button"
      className="part-box part-copy-button"
      aria-label={label ?? 'Copy'}
      data-result={result}
      onClick={copy}
    >
      <Icon key={icon} name={icon} />
      {label && <span>{result ?? label}</span>}
      <span className="part-hidden" aria-live="polite">
        {result}
      </span>
    </button>
  );
}
