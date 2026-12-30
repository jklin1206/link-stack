'use client';
import { useState } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import { diffWords } from './diffWords';
import './Diff.css';

export type DiffProps = {
  title: string;
  before: string;
  after: string;
};

export function Diff({ title, before, after }: DiffProps) {
  const [isPlain, setPlain] = useState(false);
  const pieces = diffWords(before, after);
  const count = pieces.filter((piece) => piece.kind !== 'same').length;
  return (
    <div className="part-panel part-diff">
      <div className="part-top">
        <strong>{title}</strong>
        <button type="button" aria-pressed={isPlain} onClick={() => setPlain(!isPlain)}>
          {isPlain ? 'Show changes' : 'Show result'}
        </button>
      </div>
      <div className="part-text">
        {isPlain
          ? after
          : pieces.map((piece, at) =>
              piece.kind === 'same' ? (
                <span key={at}>{piece.text}</span>
              ) : piece.kind === 'out' ? (
                <del key={at}>{piece.text}</del>
              ) : (
                <ins key={at}>{piece.text}</ins>
              ),
            )}
      </div>
      {count === 0 && <p>Nothing changed.</p>}
    </div>
  );
}
