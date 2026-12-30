import { useEffect, useRef, useState } from 'react';
import { Button } from '../base/Controls';

/** Browser panels inside other apps can refuse the clipboard API, but allow the older command. */
async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = Object.assign(document.createElement('textarea'), { value: text });
    const focused = document.activeElement;
    document.body.append(box);
    box.select();
    const isCopied = document.execCommand('copy');
    box.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    return isCopied;
  }
}

export function Copy({ text, label, quiet }: { text: string; label: string; quiet?: boolean }) {
  const [result, setResult] = useState<string>();
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    setResult((await writeClipboard(text)) ? 'Copied' : 'Not copied');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(undefined), 1400);
  };
  return (
    <Button quiet={quiet} onClick={copy}>
      <span className="swap">
        <span aria-hidden={result !== undefined} data-hidden={result ? '' : undefined}>
          {label}
        </span>
        <span aria-live="polite">{result}</span>
      </span>
    </Button>
  );
}
