'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Icon } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './AskSelection.css';

export type AskSelectionProps = {
  /** The text that people read. */
  children: ReactNode;
  /** Gets the question and the words they chose. */
  onAsk: (question: string, selected: string) => void | Promise<void>;
  /** One press for a common question. */
  shortcuts?: string[];
};

export function AskSelection({ children, onAsk, shortcuts = [] }: AskSelectionProps) {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLFormElement>(null);
  const [chosen, setChosen] = useState<{ text: string; x: number; y: number }>();
  const [question, setQuestion] = useState('');
  const { isBusy, failure, run } = useTasks({ forgets: true });

  useEffect(() => {
    const read = () => {
      if (bar.current?.contains(document.activeElement)) return;
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? '';
      const box = root.current!;
      if (!text || !selection?.rangeCount || !box.contains(selection.anchorNode)) {
        return setChosen(undefined);
      }
      const place = selection.getRangeAt(0).getBoundingClientRect();
      const frame = box.getBoundingClientRect();
      setChosen({
        text,
        x: Math.max(0, Math.min(place.left - frame.left, frame.width - 300)),
        y: place.bottom - frame.top + 8,
      });
    };
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, []);

  const ask = (words: string) => {
    if (!chosen || !words.trim()) return;
    void run(
      'ask',
      () => onAsk(words.trim(), chosen.text),
      () => {
        setQuestion('');
        setChosen(undefined);
      },
    );
  };

  return (
    <div ref={root} className="part-box part-ask-selection">
      {children}
      {chosen && (
        <form
          ref={bar}
          className="part-bar"
          style={{ left: chosen.x, top: chosen.y }}
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
          onKeyDown={(event) => event.key === 'Escape' && setChosen(undefined)}
        >
          <input
            aria-label="Ask about the chosen words"
            placeholder="Ask about this"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <Button type="submit" aria-label="Ask" disabled={!question.trim()} busy={isBusy('ask')}>
            <Icon name="up" />
          </Button>
          {shortcuts.map((words) => (
            <button key={words} type="button" onClick={() => ask(words)}>
              {words}
            </button>
          ))}
          {failure('ask') && <span role="alert">{failure('ask')}</span>}
        </form>
      )}
    </div>
  );
}
