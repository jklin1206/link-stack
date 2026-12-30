'use client';
import { CopyButton } from '../copy-button/CopyButton';
import './CodeBlock.css';

export type CodeBlockProps = {
  code: string;
  /** What it is, such as "order.json" or "Terminal". */
  title: string;
};

export function CodeBlock({ code, title }: CodeBlockProps) {
  return (
    <div className="part-panel part-code-block">
      <div className="part-head">
        <span>{title}</span>
        <CopyButton text={code} />
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it. */}
      <pre tabIndex={0} aria-label={title}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
