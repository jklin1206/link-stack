'use client';
import { useEffect, useState } from 'react';
import { Dialog } from '../dialog/Dialog';
import './ShortcutsDialog.css';

export type Shortcut = {
  /** The keys, pressed together or one after the other, such as ["⌘", "K"]. */
  keys: string[];
  label: string;
};

export type ShortcutsDialogProps = {
  groups: { name: string; shortcuts: Shortcut[] }[];
  /** Set both to open it from the app too. It opens with ? by itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const isTyping = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('input, textarea, select, [contenteditable], [role=dialog]') !== null;

export function ShortcutsDialog({ groups, open, onOpenChange }: ShortcutsDialogProps) {
  const [own, setOwn] = useState(false);
  const shown = open ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.metaKey || event.ctrlKey || isTyping(event.target)) return;
      event.preventDefault();
      setOwn(true);
      onOpenChange?.(true);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [onOpenChange]);
  return (
    <Dialog open={shown} onOpenChange={change} title="Keyboard shortcuts" wide>
      <div className="part-shortcuts">
        {groups.map((group) => (
          <section key={group.name}>
            <h3>{group.name}</h3>
            <dl>
              {group.shortcuts.map((each) => (
                <div key={each.label}>
                  <dt>{each.label}</dt>
                  <dd>
                    {each.keys.map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
